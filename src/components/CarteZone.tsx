import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radius } from '@/theme';

const ZOOM = 13;
const TUILE = 256;

/** Position en pixels « monde » (projection Web Mercator) au zoom choisi. */
function pixel(lat: number, lng: number) {
  const n = TUILE * 2 ** ZOOM;
  const x = ((lng + 180) / 360) * n;
  const r = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n;
  return { x, y };
}

/**
 * Carte de la zone approximative (cercle d'environ 1 km), jamais l'adresse exacte.
 * Fond de carte © les contributeurs d'OpenStreetMap.
 */
export function CarteZone({ lat, lng, ville }: { lat: number; lng: number; ville: string }) {
  const [largeur, setLargeur] = useState(0);
  const hauteur = 190;
  const p = pixel(lat, lng);
  const tuiles: { x: number; y: number; left: number; top: number }[] = [];
  if (largeur) {
    const gauche = p.x - largeur / 2, haut = p.y - hauteur / 2;
    for (let tx = Math.floor(gauche / TUILE); tx <= Math.floor((gauche + largeur) / TUILE); tx++) {
      for (let ty = Math.floor(haut / TUILE); ty <= Math.floor((haut + hauteur) / TUILE); ty++) {
        tuiles.push({ x: tx, y: ty, left: tx * TUILE - gauche, top: ty * TUILE - haut });
      }
    }
  }
  // 1 km ≈ combien de pixels à cette latitude
  const pxParKm = (TUILE * 2 ** ZOOM) / (40075 * Math.cos((lat * Math.PI) / 180));
  const rayon = Math.max(36, pxParKm * 1.2);
  const ouvrir = () => Linking.openURL(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=14/${lat}/${lng}`);

  return (
    <View>
      <Pressable onPress={ouvrir} accessibilityRole="link" accessibilityLabel={`Ouvrir la carte de ${ville}`}
        style={[styles.cadre, { height: hauteur }]} onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}>
        {tuiles.map((t) => (
          <Image key={`${t.x}-${t.y}`} source={{ uri: `https://tile.openstreetmap.org/${ZOOM}/${t.x}/${t.y}.png` }}
            style={{ position: 'absolute', left: t.left, top: t.top, width: TUILE, height: TUILE }} />
        ))}
        {largeur ? (
          <View pointerEvents="none" style={[styles.zone, { width: rayon * 2, height: rayon * 2, borderRadius: rayon, left: largeur / 2 - rayon, top: hauteur / 2 - rayon }]} />
        ) : null}
        <View style={styles.agrandir}><Ionicons name="expand-outline" size={16} color={colors.text} /></View>
      </Pressable>
      <Text style={styles.credit}>Zone approximative · © les contributeurs d’OpenStreetMap</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cadre: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.vignette },
  zone: { position: 'absolute', backgroundColor: colors.marqueVoile, borderWidth: 3, borderColor: colors.marqueFonce },
  agrandir: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  credit: { fontSize: 11, color: colors.textMuted, marginTop: 6 },
});
