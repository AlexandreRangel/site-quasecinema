# site-quasecinema

Site institucional estático da **Quase-Cinema Lab** (Quase-Cinema Lab LTDA). HTML, CSS e JS puros, sem build.

Site publicado: https://quasecinema.org/ (domínio próprio no GitHub Pages; o endereço antigo https://alexandrerangel.github.io/site-quasecinema/ redireciona para ele).

## Páginas

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Home: Arte e Tecnologia, serviços, prévia dos trabalhos, autoria (Alexandre Rangel) |
| `sobre.html` | Empresa e autoria: missão (literatura, técnica e arte), Alexandre Rangel, links para quasecinema.org, alexandrerangel.art.br e bio, dados da empresa |
| `trabalhos.html` | Portfólio: 15 trabalhos com imagem, título, ano e texto curto, com links para as páginas das obras em alexandrerangel.art.br |
| `tecno-tarot.html` | Visão geral do app Tecno Tarot, com link para tecnotarot.com |
| `suporte.html` | Suporte e FAQ do Tecno Tarot e apps (Support URL para as lojas) |
| `privacidade.html` | Política de Privacidade PT + EN (Privacy Policy URL para as lojas) |

Idioma: português por padrão; inglês com `?lang=en` na mesma página (ex.: `suporte.html?lang=en`). O idioma é mantido nos links internos.

Arquivos compartilhados: `css/site.css`, `js/site.js` (i18n, fundo animado em canvas que fica estático com `prefers-reduced-motion` e pausa com a aba oculta), `js/analytics.js` (Google Analytics 4, ID `G-5C44THF9QT`, com aviso de consentimento; sem consentimento nada é carregado), `assets/logo-header.png` (logo original, fundo branco), `assets/logo-header-dark.png` (versão clara sobre transparente, usada no cabeçalho escuro), `assets/logo-mark.png` e `assets/logo-mark-dark.png` (marca do projetor), `assets/favicon.png`, `assets/apple-touch-icon.png`, `assets/portfolio/*.jpg` e `*-640.jpg` (imagens dos trabalhos em 1200px e 640px, usadas em `srcset`), `assets/fonts/space-grotesk-*.woff2` (Space Grotesk, OFL, auto-hospedada — a marca não depende da fonte do SO), `robots.txt`, `sitemap.xml`, `.nojekyll`.

## SEO

- OG/Twitter com `assets/og-image.png` (1200x630), `hreflang` PT/EN e x-default (`?lang=en`) em todas as páginas.
- JSON-LD (`Organization` + `Person` + `WebSite` + nó da página) no `<head>`; `trabalhos.html` traz `CollectionPage` com `ItemList` dos 15 destaques.
- `sitemap.xml` é gerado por `python scripts/sitemap.py`, que usa a data do último commit de cada página como `lastmod`. Rode antes de publicar quando alguma página mudar.

## Rodar localmente

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Publicar no GitHub Pages

1. Antes de publicar, rodar `python scripts/sitemap.py` para atualizar o `lastmod` do `sitemap.xml`.
2. Commit e push na branch `main`.
3. O GitHub Pages (Settings > Pages: *Deploy from a branch*, `main`, pasta `/ (root)`) publica em 1 ou 2 minutos em https://quasecinema.org/.

GitHub Pages também serve as páginas sem extensão (`/suporte`, `/privacidade`).

## Domínio quasecinema.org

O domínio próprio **está configurado**: o repo tem o arquivo `CNAME` com `quasecinema.org`, e o site é servido em https://quasecinema.org/ com HTTPS. Mudanças de DNS ou de domínio só com aprovação do Alexandre.

URLs para as lojas: `https://quasecinema.org/suporte` e `https://quasecinema.org/privacidade`.

Atenção: se o e-mail do domínio usa registros MX, não alterá-los ao mexer no DNS.

## Regras de conteúdo

- Não publicar CPF, contatos do contador nem lista de CNAEs.
- Não citar clientes sob NDA; se preciso, "multinacional de tecnologia".
- O software se escreve sempre `quasi-dj` (minúsculo, com hífen).
- Sem travessões no texto; usar hífen ou reescrever.
- Não citar BRISA nem Epson; não inventar prêmios.
- Ao citar sites, citar os dois: https://quasecinema.org e https://alexandrerangel.art.br

## Trabalhos (portfólio)

Os cards de `trabalhos.html` (e os 6 primeiros na home) seguem a ordem do SPEC v2. Para trocar uma imagem, substituir o arquivo em `assets/portfolio/` mantendo o nome; as imagens são recortadas em 4:3 com `object-fit: cover`. O texto alternativo em inglês fica em `data-alt-en` e é aplicado por `js/site.js` com `?lang=en`.
