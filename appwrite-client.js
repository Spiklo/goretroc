/* Client Appwrite Web SDK — GORETROC. Ne jamais y placer une clé API serveur. */
(() => {
  // Toujours publier un objet diagnostic, même si le SDK ou la configuration manque.
  window.GORETROC_BACKEND = { ready: false, error: "Initialisation Appwrite non terminée" };
  const config = window.GORETROC_CONFIG;
  if (!window.Appwrite) {
    window.GORETROC_BACKEND.error = "SDK Appwrite absent : vérifier le chargement du CDN.";
    return;
  }
  if (!config) {
    window.GORETROC_BACKEND.error = "Configuration Appwrite absente : appwrite.config.js non chargé.";
    return;
  }
  try {
    const required = ["Client", "Account", "TablesDB", "Storage", "ID", "Query", "Permission", "Role"];
    const missing = required.filter(name => !window.Appwrite[name]);
    if (missing.length) {
      window.GORETROC_BACKEND.error = "SDK Appwrite incomplet. Éléments absents : " + missing.join(", ");
      return;
    }
    const client = new Appwrite.Client().setEndpoint(config.endpoint).setProject(config.projectId);
    const account = new Appwrite.Account(client);
    const tablesDB = new Appwrite.TablesDB(client);
    const storage = new Appwrite.Storage(client);
    const requireDatabase = () => {
      if (!config.databaseId) throw new Error("Identifiant de base de données manquant dans appwrite.config.js.");
      if (!config.tableId) throw new Error("Identifiant de table manquant dans appwrite.config.js.");
      return config.databaseId;
    };
    const backend = {
      ready: true, client, account, tablesDB, storage, config, error: null,
      async currentUser() {
        try { return await account.get(); }
        catch (e) { if (e && e.code === 401) return null; throw e; }
      },
      async register({ name, email, password }) {
        await account.create({ userId: Appwrite.ID.unique(), email: email.trim(), password, name: name.trim() });
        await account.createEmailPasswordSession({ email: email.trim(), password });
        return account.get();
      },
      async login({ email, password }) {
        await account.createEmailPasswordSession({ email: email.trim(), password });
        return account.get();
      },
      async logout() { return account.deleteSession({ sessionId: "current" }); },
      async listPublicListings() {
        const result = await tablesDB.listRows({
          databaseId: requireDatabase(), tableId: config.tableId,
          queries: [Appwrite.Query.equal("status", ["published"]), Appwrite.Query.orderDesc("$createdAt"), Appwrite.Query.limit(50)]
        });
        return result.rows;
      },
      async createListing(input, user) {
        if (!user) throw new Error("Connectez-vous pour publier une annonce.");
        let uploadedImage = null;
        if (input.imageFile) {
          try { uploadedImage = await backend.uploadListingImage(input.imageFile, user); }
          catch (cause) { throw Object.assign(new Error("La photo n’a pas pu être envoyée."), { photoRefusee: true, cause }); }
        }
        const data = {
          title: String(input.title || "").trim(), description: String(input.description || "").trim(),
          category: String(input.category || "Objets").trim(), listing_type: String(input.listing_type || "barter").trim(),
          city: String(input.city || "").trim(), postal_code: String(input.postal_code || "").trim(),
          owner_id: user.$id, status: "published", ...(uploadedImage ? { image_ids: uploadedImage.$id } : {})
        };
        if (!data.title || !data.description || !data.category || !data.city) throw new Error("Titre, description, catégorie et ville sont obligatoires.");
        try {
          return await tablesDB.createRow({
            databaseId: requireDatabase(), tableId: config.tableId, rowId: Appwrite.ID.unique(), data,
            permissions: [Appwrite.Permission.read(Appwrite.Role.any()), Appwrite.Permission.update(Appwrite.Role.user(user.$id)), Appwrite.Permission.delete(Appwrite.Role.user(user.$id))]
          });
        } catch (error) {
          if (uploadedImage) { try { await storage.deleteFile({ bucketId: config.storageBucketId, fileId: uploadedImage.$id }); } catch (_) {} }
          throw error;
        }
      },
      async uploadListingImage(file, user) {
        if (!user) throw new Error("Connectez-vous pour ajouter une photo.");
        if (!config.storageBucketId) throw new Error("Identifiant du bucket manquant.");
        if (!file || !file.type || !file.type.startsWith("image/")) throw new Error("Choisissez un fichier image.");
        if (file.size > 5 * 1024 * 1024) throw new Error("La photo doit faire 5 Mo maximum.");
        return storage.createFile({ bucketId: config.storageBucketId, fileId: Appwrite.ID.unique(), file,
          permissions: [Appwrite.Permission.read(Appwrite.Role.any()), Appwrite.Permission.update(Appwrite.Role.user(user.$id)), Appwrite.Permission.delete(Appwrite.Role.user(user.$id))]
        });
      },
      imagePreviewUrl(fileId) {
        if (!fileId) return "";
        // getFilePreview (images transformées) n'existe pas dans l'offre gratuite d'Appwrite.
        return storage.getFileView({ bucketId: config.storageBucketId, fileId }).toString();
      }
    };
    window.GORETROC_BACKEND = backend;
  } catch (error) {
    window.GORETROC_BACKEND = { ready: false, error: error && error.message ? error.message : String(error) };
  }
})();
