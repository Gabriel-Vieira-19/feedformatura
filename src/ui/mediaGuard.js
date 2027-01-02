/*
  Segurar o dedo (ou clicar com o botão direito) em uma foto ou vídeo não abre mais o menu do navegador
  (copiar imagem, baixar, compartilhar, abrir em outra aba). Isso dificulta baixar as publicações dos outros.
  Não é à prova de captura de tela: nenhum site consegue impedir isso.
*/
const MEDIA = "img, video, canvas, .print-media, .viewer, .collage-stage, .stage";

document.addEventListener("contextmenu", event => {
  if (event.target instanceof Element && event.target.closest(MEDIA)) event.preventDefault();
}, true);

document.addEventListener("dragstart", event => {
  if (event.target instanceof Element && event.target.closest("img, video, canvas")) event.preventDefault();
}, true);
