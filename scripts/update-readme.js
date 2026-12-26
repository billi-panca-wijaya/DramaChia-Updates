const fs = require("fs");
const path = require("path");

const WEBSITE_URL = "https://www.dramachia.com";
const ADULT_PORTAL_URL = "https://ytta.dramachia.com";
const TELEGRAM_URL = "https://t.me/MrBuhuy";
const WHATSAPP_URL = "https://wa.me/6282211812787";
const SUPPORT_URL = "https://fansku.id/dramachia";
const SOURCE_REPO_URL = "https://github.com/billi-panca-wijaya/anime-movies-18-";

const ANIME_API_BASE = (
  process.env.ANIME_API_BASE_URL || "https://www.sankavollerei.web.id"
).replace(/\/+$/, "");

const MOVIES_API_BASE = (
  process.env.MOVIES_API_BASE_URL || "https://en.sankavollerei.web.id"
).replace(/\/+$/, "");

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
};

async function fetchJson(url) {
  try {
    const res = await fetch(url, {
      headers: HEADERS,
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      console.warn(`WARN HTTP ${res.status} for ${url}`);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn(`WARN fetch failed for ${url}: ${err.message}`);
    return null;
  }
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function truncate(text, max = 28) {
  const clean = String(text || "Untitled").trim();
  return clean.length > max ? clean.slice(0, max - 3) + "..." : clean;
}

function isSafeHttps(url) {
  return typeof url === "string" && /^https:\/\//i.test(url.trim());
}

function renderCardRow(items, type) {
  if (!items || items.length === 0) {
    return `    <td align="center">Katalog sedang diperbarui — kunjungi <a href="${WEBSITE_URL}">${WEBSITE_URL}</a></td>`;
  }
  return items
    .slice(0, 6)
    .map((item) => {
      const title = escapeHtml(truncate(item.title, 26));
      const poster = isSafeHttps(item.poster)
        ? item.poster
        : `${WEBSITE_URL}/images/poster-fallback.svg`;
      const href =
        type === "anime"
          ? `${WEBSITE_URL}/anime/${encodeURIComponent(item.slug)}`
          : `${WEBSITE_URL}/movies/${encodeURIComponent(item.slug)}`;
      const meta = escapeHtml(item.meta || "");
      return `    <td align="center" width="145" valign="top">
      <a href="${href}">
        <img src="${poster}" alt="${title}" width="120" height="170" />
        <br/><sub><b>${title}</b></sub>${meta ? `<br/><sub>${meta}</sub>` : ""}
      </a>
    </td>`;
    })
    .join("\n");
}

function renderGenreBadges(genres) {
  const colors = ["FF2E88", "F43F8E", "DB2777", "BE185D", "9D174D"];
  const list =
    genres.length > 0
      ? genres.slice(0, 12)
      : [
          { slug: "action", name: "Action" },
          { slug: "adventure", name: "Adventure" },
          { slug: "comedy", name: "Comedy" },
          { slug: "drama", name: "Drama" },
          { slug: "fantasy", name: "Fantasy" },
          { slug: "romance", name: "Romance" },
          { slug: "sci-fi", name: "Sci-Fi" },
          { slug: "slice-of-life", name: "Slice of Life" },
          { slug: "supernatural", name: "Supernatural" },
          { slug: "thriller", name: "Thriller" },
        ];

  const badges = list.map((g, i) => {
    const color = colors[i % colors.length];
    const label = encodeURIComponent(String(g.name || g.slug).replace(/ /g, "_").replace(/-/g, "--"));
    return `[![${g.name}](https://img.shields.io/badge/${label}-${color}?style=for-the-badge)](${WEBSITE_URL}/genre/${encodeURIComponent(g.slug)})`;
  });

  const row1 = badges.slice(0, 6).join("\n");
  const row2 = badges.slice(6, 12).join("\n");
  return row2 ? `${row1}\n\n${row2}` : row1;
}

function formatWibDate() {
  return (
    new Date().toLocaleString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }) + " WIB"
  );
}

function mapMovieOrTv(raw, kind) {
  const id = raw.id || raw.tmdbId;
  const slug = id ? `${kind}-${id}` : String(raw.slug || "");
  const year = String(raw.release_date || raw.first_air_date || "").slice(0, 4);
  const rating = raw.rating || raw.vote_average;
  return {
    slug,
    title: raw.title || raw.name || "Untitled",
    poster: raw.poster || raw.poster_path || "",
    meta: [year, rating ? `${Number(rating).toFixed(1)}/10` : ""].filter(Boolean).join(" | "),
  };
}

function buildMarkdown({
  latestAnime,
  popularAnime,
  trendingMovies,
  latestSeries,
  genres,
  animePages,
  moviePages,
  updatedAt,
}) {
  return `<!--
  DramaChia Auto-Updated Catalog README (Dark + Pink Edition)
  Updated automatically every 6 hours by GitHub Actions
  Last Update: ${updatedAt}
-->

<div align="center">

<img src="./assets/banner.svg" alt="DramaChia — Anime, Movies & TV Series Sub Indo HD" width="100%"/>
<img src="./assets/typing.svg" alt="DramaChia Tagline" width="100%"/>

<br/>

<p align="center">
  <b>DramaChia</b> adalah platform streaming <b>Anime</b>, <b>Movies</b>, dan <b>TV Series</b> subtitle Indonesia kualitas HD dengan desain <b>Dark + Pink</b> yang modern, ringan, dan responsif di PC maupun Mobile. Dilengkapi pemutar multi-server, pencarian instan, pagination penuh di seluruh katalog, daftar tonton member, sistem level &amp; Wall of Fame, serta portal 18+ yang terpisah dan terlindungi verifikasi usia.
</p>

<br/>

<a href="${WEBSITE_URL}">
  <img src="https://img.shields.io/badge/Kunjungi_Website-FF2E88?style=for-the-badge&logoColor=white" alt="Website"/>
</a>
&nbsp;
<a href="${WEBSITE_URL}/update">
  <img src="https://img.shields.io/badge/Update_Anime-F43F8E?style=for-the-badge&logoColor=white" alt="Update Anime"/>
</a>
&nbsp;
<a href="${WEBSITE_URL}/movies">
  <img src="https://img.shields.io/badge/Movies_%26_TV-DB2777?style=for-the-badge&logoColor=white" alt="Movies & TV"/>
</a>
&nbsp;
<a href="${WEBSITE_URL}/batch">
  <img src="https://img.shields.io/badge/Download_Batch-BE185D?style=for-the-badge&logoColor=white" alt="Batch"/>
</a>
&nbsp;
<a href="${WEBSITE_URL}/schedule">
  <img src="https://img.shields.io/badge/Jadwal_Rilis-27263B?style=for-the-badge&logoColor=F9A8D4" alt="Jadwal Rilis"/>
</a>

<br/><br/>

![Anime Update](https://img.shields.io/badge/Halaman_Update_Anime-${animePages}+-FF2E88?style=flat-square)
![Movies & TV](https://img.shields.io/badge/Halaman_Movies_%26_TV-${moviePages}+-DB2777?style=flat-square)
![Genre](https://img.shields.io/badge/Genre_Anime-${genres.length || 30}+-F43F8E?style=flat-square)
![Auto Update](https://img.shields.io/badge/Auto_Update-Setiap_6_Jam-201F31?style=flat-square&logo=github-actions&logoColor=F9A8D4)

</div>

<br/>

<img src="./assets/wave.svg" alt="" width="100%"/>

<br/>

## Anime Update Terbaru

<div align="center">

<table>
  <tr>
${renderCardRow(latestAnime, "anime")}
  </tr>
</table>

<br/>

<a href="${WEBSITE_URL}/update">
  <img src="https://img.shields.io/badge/Lihat_Semua_Update_Anime-FF2E88?style=for-the-badge" alt="Lihat Update Anime"/>
</a>

</div>

<br/>

<img src="./assets/wave.svg" alt="" width="100%"/>

<br/>

## Anime Populer

<div align="center">

<table>
  <tr>
${renderCardRow(popularAnime, "anime")}
  </tr>
</table>

<br/>

<a href="${WEBSITE_URL}/popular">
  <img src="https://img.shields.io/badge/Lihat_Top_Anime_Populer-F43F8E?style=for-the-badge" alt="Lihat Anime Populer"/>
</a>

</div>

<br/>

<img src="./assets/wave.svg" alt="" width="100%"/>

<br/>

## Movies Trending

<div align="center">

<table>
  <tr>
${renderCardRow(trendingMovies, "movie")}
  </tr>
</table>

<br/>

<a href="${WEBSITE_URL}/movies?tab=trending&page=1">
  <img src="https://img.shields.io/badge/Jelajah_Semua_Movies-DB2777?style=for-the-badge" alt="Jelajah Movies"/>
</a>

</div>

<br/>

<img src="./assets/wave.svg" alt="" width="100%"/>

<br/>

## TV Series Terbaru

<div align="center">

<table>
  <tr>
${renderCardRow(latestSeries, "movie")}
  </tr>
</table>

<br/>

<a href="${WEBSITE_URL}/movies?tab=tv&page=1">
  <img src="https://img.shields.io/badge/Jelajah_Semua_TV_Series-BE185D?style=for-the-badge" alt="Jelajah TV Series"/>
</a>

</div>

<br/>

<img src="./assets/wave.svg" alt="" width="100%"/>

<br/>

## Genre Anime Terpadu

<div align="center">

${renderGenreBadges(genres)}

</div>

<br/>

<img src="./assets/wave.svg" alt="" width="100%"/>

<br/>

## Fitur Utama DramaChia

| Fitur | Deskripsi |
| :--- | :--- |
| **Anime Sub Indo HD** | Katalog Ongoing, Populer, Update Terbaru, Tamat, Batch, Movie, Jadwal Rilis, dan Indeks A-Z. |
| **Movies & TV Series** | Film trending, rating tertinggi, upcoming, dan serial TV lengkap per-season dengan server \`VHD-1\` hingga \`VHD-5\`. |
| **Multi-Server & Download** | Pergantian server instan, auto-resolve mirror, opsi download berbagai resolusi, serta subtitle. |
| **Pencarian Instan & Pagination** | Live search mulai 1 karakter dengan pagination penuh di setiap kategori dan genre. |
| **Akun Member & Keamanan** | Login Google OAuth & Email/Password, Cloudflare Turnstile, 2FA TOTP, Bookmark, dan Histori tontonan. |
| **Sistem Level & Wall of Fame** | XP otomatis dari durasi menonton & diskusi, lengkap dengan papan peringkat dan foto profil member. |
| **Notifikasi Realtime (SSE)** | Pembaruan episode terbaru dan pengumuman langsung via Server-Sent Events & Browser Push. |
| **Portal 18+ Terpisah (YTTA)** | Diisolasi di subdomain khusus dengan proteksi wajib login dan verifikasi usia minimal 18 tahun. |

<br/>

<img src="./assets/wave.svg" alt="" width="100%"/>

<br/>

## Quick Links

| Menu | Tautan | Keterangan |
| :--- | :--- | :--- |
| **Beranda Anime** | [${WEBSITE_URL}](${WEBSITE_URL}) | Halaman utama DramaChia |
| **Update Terbaru** | [${WEBSITE_URL}/update](${WEBSITE_URL}/update) | Rilis episode anime terbaru |
| **Ongoing** | [${WEBSITE_URL}/ongoing](${WEBSITE_URL}/ongoing) | Anime sedang tayang musim ini |
| **Populer** | [${WEBSITE_URL}/popular](${WEBSITE_URL}/popular) | Peringkat anime terpopuler |
| **Movies & TV Series** | [${WEBSITE_URL}/movies](${WEBSITE_URL}/movies) | Katalog film & serial TV lengkap |
| **Download Batch** | [${WEBSITE_URL}/batch](${WEBSITE_URL}/batch) | Paket batch anime tamat |
| **Jadwal Rilis** | [${WEBSITE_URL}/schedule](${WEBSITE_URL}/schedule) | Jadwal tayang mingguan |
| **Wall of Fame** | [${WEBSITE_URL}/wall-of-fame](${WEBSITE_URL}/wall-of-fame) | Leaderboard member teraktif |
| **Portal 18+ (YTTA)** | [${ADULT_PORTAL_URL}](${ADULT_PORTAL_URL}) | Area khusus member terverifikasi 18+ |
| **FAQ & Bantuan** | [${WEBSITE_URL}/faq](${WEBSITE_URL}/faq) | Pertanyaan yang sering diajukan |
| **Kontak & Iklan** | [${WEBSITE_URL}/kontak](${WEBSITE_URL}/kontak) | Telegram, WhatsApp, dan email resmi |
| **DMCA** | [${WEBSITE_URL}/dmca](${WEBSITE_URL}/dmca) | Informasi hak cipta & takedown |
| **Dukung Server** | [${SUPPORT_URL}](${SUPPORT_URL}) | Dukungan operasional server |

<br/>

<div align="center">

<img src="./assets/stats-card.svg" alt="DramaChia Stats" width="210"/>

<br/><br/>

<a href="${TELEGRAM_URL}">
  <img src="https://img.shields.io/badge/Telegram-@MrBuhuy-FF2E88?style=flat-square&logo=telegram&logoColor=white" alt="Telegram"/>
</a>
&nbsp;
<a href="${WHATSAPP_URL}">
  <img src="https://img.shields.io/badge/WhatsApp-Hubungi_Admin-25D366?style=flat-square&logo=whatsapp&logoColor=white" alt="WhatsApp"/>
</a>
&nbsp;
<a href="${SOURCE_REPO_URL}">
  <img src="https://img.shields.io/badge/Source_Code-GitHub-27263B?style=flat-square&logo=github&logoColor=F9A8D4" alt="Source Code"/>
</a>

<br/><br/>

![Next.js 16](https://img.shields.io/badge/Next.js_16-201F31?style=flat-square&logo=next.js&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-201F31?style=flat-square&logo=react&logoColor=F9A8D4)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-201F31?style=flat-square&logo=tailwindcss&logoColor=F43F8E)
![Redis](https://img.shields.io/badge/Redis-201F31?style=flat-square&logo=redis&logoColor=FF2E88)
![Docker](https://img.shields.io/badge/Docker-201F31?style=flat-square&logo=docker&logoColor=F9A8D4)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-201F31?style=flat-square&logo=github-actions&logoColor=F43F8E)

<br/>

<sub>Made with love by <a href="${TELEGRAM_URL}">@MrBuhuy</a> | Terakhir diperbarui: ${updatedAt}</sub>

</div>
`;
}

async function main() {
  console.log("Fetching latest DramaChia public catalogs...");
  const [recentRes, popularRes, genresRes, moviesRes, seriesRes] = await Promise.all([
    fetchJson(`${ANIME_API_BASE}/anime/samehadaku/recent?page=1`),
    fetchJson(`${ANIME_API_BASE}/anime/samehadaku/popular?page=1`),
    fetchJson(`${ANIME_API_BASE}/anime/samehadaku/genres`),
    fetchJson(`${MOVIES_API_BASE}/movie/trending/movie?period=day&page=1`),
    fetchJson(`${MOVIES_API_BASE}/movie/series?page=1`),
  ]);

  const latestAnime = (recentRes?.data?.animeList || []).map((a) => ({
    slug: a.animeId || a.slug || "",
    title: a.title || "Untitled",
    poster: a.poster || "",
    meta: a.episodes ? `Ep ${a.episodes}` : a.releasedOn || "",
  })).filter((a) => a.slug);

  const popularAnime = (popularRes?.data?.animeList || []).map((a) => ({
    slug: a.animeId || a.slug || "",
    title: a.title || "Untitled",
    poster: a.poster || "",
    meta: a.score ? `Skor ${String(a.score).replace(/[^0-9.]/g, "")}` : a.status || "",
  })).filter((a) => a.slug);

  const genres = (genresRes?.data?.genreList || [])
    .map((g) => ({
      slug: String(g.genreId || g.slug || "").trim(),
      name: String(g.title || g.name || "").trim(),
    }))
    .filter((g) => g.slug && g.name);

  const trendingMovies = (Array.isArray(moviesRes?.data) ? moviesRes.data : [])
    .map((m) => mapMovieOrTv(m, "movie"))
    .filter((m) => m.slug);

  const latestSeries = (Array.isArray(seriesRes?.data) ? seriesRes.data : [])
    .map((t) => mapMovieOrTv(t, "tv"))
    .filter((t) => t.slug);

  const animePages = recentRes?.pagination?.totalPages || 900;
  const moviePages = seriesRes?.pagination?.total_pages || 1000;
  const updatedAt = formatWibDate();

  console.log(
    `Fetched: animeLatest=${latestAnime.length}, animePopular=${popularAnime.length}, genres=${genres.length}, movies=${trendingMovies.length}, series=${latestSeries.length}`
  );

  const md = buildMarkdown({
    latestAnime,
    popularAnime,
    trendingMovies,
    latestSeries,
    genres,
    animePages,
    moviePages,
    updatedAt,
  });

  const outPath = path.join(__dirname, "..", "README.md");
  fs.writeFileSync(outPath, md, "utf8");
  console.log(`README.md written to ${outPath}`);
}

main().catch((err) => {
  console.error("Failed to generate README:", err);
  process.exit(1);
});
