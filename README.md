# portfolio

Site de portfólio pessoal de Gustavo Lucena — HTML/CSS/JS estático, publicado no GitHub Pages.

## Estrutura

```
index.html            Work (home)
about/index.html      About
contact/index.html    Contact
termoli/index.html    Case: Rebranding Termoli
acaso-employee/       Case: Acaso Employee Branding
assets/
  css/style.css       Tokens, tipografia e breakpoints
  js/main.js          Interações (barra de projetos, smooth scroll, vídeos lazy, cursor)
  js/sound.js         Vozes dos sons de interface (as mesmas do Sprinter)
  js/vendor/          Bibliotecas de terceiros (Lenis, do npm; Cuelume, copiada do Sprinter)
  icons/sprite.svg    Ícones Phosphor + ícones dos projetos (gerado; fontes em /icons-src)
  img/                Imagens otimizadas (WebP, várias larguras — gerado)
  video/              Vídeos otimizados (H.264 + poster — gerado)
  logos/              Logos SVG (colaborações e ferramentas)
assets-src/           Originais em alta (NÃO vão para o git)
scripts/              Pipeline de otimização
```

## Breakpoints

| Nome   | Largura       |
| ------ | ------------- |
| Mobile | < 810px       |
| Tablet | 810 – 1199px  |
| Web    | ≥ 1200px      |

CSS é mobile-first: estilos base = mobile, depois `@media (min-width: 810px)` e `@media (min-width: 1200px)`.

## Fontes e ícones

- **Instrument Sans** (400, 500) e **Sometype Mono** (400, 700) via Google Fonts.
- **Phosphor Icons** (peso regular) num sprite SVG local. Para adicionar um ícone, inclua o nome
  (veja em [phosphoricons.com](https://phosphoricons.com)) em `scripts/icons.mjs` e rode `npm run icons`:

  ```html
  <svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#arrow-up-right"></use></svg>
  ```

## Home e barras

O cabeçalho de todas as páginas são duas barras: navegação (Work/About/Contact) e projetos (ícones).
Na Home elas ficam no centro da tela; no hover de um ícone aparecem o nome embaixo, um card de
informações acima e a capa do projeto em tela cheia, com efeito "dock" (o ícone e os vizinhos crescem).
No toque, o primeiro toque mostra a prévia e o segundo abre.

No mobile (< 810px) a Home muda: a navegação fica fixa no topo e a barra de projetos fica maior no
meio da tela, como um carrossel com rolagem lateral e snap (o swipe funciona em qualquer área livre da tela). Ela começa estacionada à direita, sem
projeto selecionado, com uma mão animada (ícone `hand-pointing`, embutido no HTML) indicando o swipe
— sempre que a barra volta a esse ponto, inclusive ao voltar de um case. O ícone centralizado
é o ativo (capa, nome e card embaixo); tocar em outro o centraliza, e tocar no centralizado abre o case.
Nas outras páginas (cases, About, Contact), no mobile, só a navegação aparece (a barra de projetos some).

Ao clicar num projeto, a transição usa **View Transitions** entre páginas (Chrome/Edge/Safari 18+;
o Firefox só navega normalmente): as barras sobem e a capa vira a imagem de topo da página do case.

No About, o avatar sai da barra e vira a foto grande do topo (mesma transição entre páginas). Ao rolar,
a foto encolhe e volta para o espaço do avatar na barra, que reabre; no topo ela sai de novo
(`main.js`, bloco "About: the photo docks into the bar").

Para adicionar um projeto: ícone SVG de uma cor em `icons-src/project-<nome>.svg` + `npm run icons`,
o ícone no cabeçalho das 4 páginas, e na Home um `.preview` e uma `.cover`.

## Smooth scroll

Usa o [Lenis](https://github.com/darkroomengineering/lenis) — a mesma lib do componente "Smooth Scroll"
do Framer — com as mesmas configurações (intensidade 10 → `duration: 1`, easing exponencial).
Suaviza a rolagem vertical das páginas internas (a Home não rola).
Fica desligado para quem ativa "reduzir movimento" no sistema e não altera o scroll por toque.
O arquivo é servido localmente (`assets/js/vendor/lenis.min.js`); para atualizar:
`npm update lenis && npm run vendor`.

## Sons

Três sons sintetizados na hora pela Cuelume (MIT, sem arquivos de áudio), iguais aos do Sprinter:

- **pop**: qualquer toque, cada projeto que passa na barra e a foto do About encaixando na barra;
- **view**: abrir ou voltar de uma página (toca na chegada, junto com a transição);
- **done**: concluir algo. Ainda sem uso no site.

Não há botão para desligar. Os navegadores só liberam áudio depois do primeiro clique. Vozes em `assets/js/sound.js`; gatilhos no início do `main.js`.

## Fluxo de trabalho

```bash
npm install          # uma vez: sharp, ffmpeg-static, phosphor
npm run serve        # preview em http://localhost:8080
```

### Adicionando imagens e vídeos

1. Coloque o original em alta em `assets-src/<pasta>/`.
2. Registre em `scripts/assets.config.mjs` (larguras desejadas para imagens, largura máxima para vídeos).
3. Rode `npm run optimize` — gera WebP responsivos em `assets/img/` e MP4 (H.264, sem áudio, faststart)
   + poster em `assets/video/`. Imagens com cores chapadas saem em WebP lossless automaticamente.
4. Use no HTML com `srcset`/`sizes` (imagens) ou `data-autoplay` (vídeos que tocam só quando visíveis).
5. Rode `npm run size` para conferir o tamanho total publicado.

### Limites do GitHub

- Arquivo > 100 MB é bloqueado; > 50 MB gera aviso.
- GitHub Pages: site publicado até 1 GB e ~100 GB/mês de banda (limite flexível).
- Orçamento deste projeto: nenhum arquivo acima de ~5 MB e site total bem abaixo de 150 MB.

## Publicação

O GitHub Pages serve a branch `main` a partir da raiz (`Settings → Pages → Deploy from a branch → main / root`).
Como é um site de projeto, a URL fica em `https://lucenagus.github.io/portfolio/` — por isso todos os
links e caminhos de assets são **relativos**.

## Licença

Código (HTML/CSS/JS/scripts) sob **MIT**; conteúdo (imagens, vídeos, textos, trabalhos) com
**todos os direitos reservados**. Marcas de clientes e ferramentas pertencem aos seus donos.
Detalhes em [LICENSE](LICENSE).
