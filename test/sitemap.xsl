<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">
<xsl:output method="html" encoding="UTF-8"/>
<xsl:template match="/"><html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Plan du site GORETROC</title>
<style>body{font-family:-apple-system,Inter,sans-serif;background:#E4E7EE;color:#1E2533;margin:0;padding:24px}h1{font-size:24px}p{color:#555E70}
ul{list-style:none;padding:0}li{background:#fff;border-radius:14px;padding:12px 14px;margin-bottom:8px}a{color:#0B7F73;font-weight:700;word-break:break-all}small{display:block;color:#555E70;margin-top:2px}</style></head>
<body><h1>Plan du site GORETROC</h1><p>Cette page sert aux moteurs de recherche comme Google. <xsl:value-of select="count(s:urlset/s:url)"/> pages, mises à jour chaque nuit.</p>
<ul><xsl:for-each select="s:urlset/s:url"><li><a href="{s:loc}"><xsl:value-of select="s:loc"/></a><small>Mise à jour : <xsl:value-of select="s:lastmod"/></small></li></xsl:for-each></ul></body></html></xsl:template>
</xsl:stylesheet>
