import { escapeHtml } from "../lib/utils.js";
import { icons } from "../ui/icons.js";

/* Central de ajuda: tudo do app explicado em linguagem simples. Para mudar um texto, edite a lista abaixo. */

const sections = [
  {
    title: "Primeiros passos",
    items: [
      ["O que é este app?", "É o feed da formatura. Todo mundo tira fotos, boomerangs e colagens na hora, publica aqui e vê o que os outros publicaram. Dá para curtir as publicações."],
      ["Preciso criar conta?", "Não. Você só escreve seu nome na entrada. Depois pode trocar o nome quando quiser, tocando em Perfil."],
      ["Quem vê as minhas fotos?", "As outras pessoas da formatura veem o que você publicar, junto com o seu nome. A organização da formatura tem acesso a todas as publicações, inclusive aos originais. Rascunhos só você vê, porque ficam no seu aparelho."],
    ],
  },
  {
    title: "Tirar foto e boomerang",
    items: [
      ["Como tiro uma foto?", "Toque no botão redondo com o capelo no meio da barra de baixo. A câmera abre em tela cheia. Toque no botão grande para tirar. Depois você escolhe: Publicar na festa, Salvar sem publicar ou Tirar outra."],
      ["Como gravo um vídeo?", "Na câmera, toque em VÍDEO embaixo do botão grande. Toque no botão para começar e toque de novo para parar. O vídeo grava com som e vai até 30 segundos (para sozinho). Na tela seguinte, veja o vídeo e publique. O primeiro vídeo pede permissão para usar o microfone."],
      ["Como coloco música na minha publicação?", "O botão ♪ Música fica sempre no mesmo lugar, no alto e ao centro da tela, antes e depois de gravar. Boomerang não tem som próprio; a música da prévia para quando você começa a gravar. Em vídeo e boomerang ele já aparece na câmera, antes de gravar; na foto ele aparece depois que você tirou a foto. Em todos eles também dá para escolher depois de gravar, na tela de revisão, escolha na biblioteca (abas como Em alta no Brasil, Mais ouvidas de 2026, Sertanejo, Funk, Pagode, Pop internacional, Clássicos e Formatura e despedida) ou procure pelo nome da música ou do artista, sem limite. Toque no nome do artista para ver as músicas mais tocadas dele, e em Ver mais para mais resultados. Toque na capa para ouvir o trecho de 30 segundos e toque em Usar. Depois de escolher, você decide como ela aparece na publicação: Capa (com a capa, o nome e o artista), Faixa (só uma linha com o nome) ou Só o som (apenas um botão ♪) ou Sem ícone (a música toca, mas não aparece nada na foto). Na colagem a música sempre toca sem ícone. Depois de escolher, você também pode arrastar a capa ou a faixa com o dedo para o lugar que quiser na foto. Para trocar ou tirar a música, toque no X da faixa. No feed, quem vê toca na faixa com a música para ouvir. Vídeos também podem ter música: ela toca junto com o som do vídeo. Nas fotos e boomerangs a música toca no volume normal. Só nos vídeos, onde o som do ambiente, a sua voz e a música se misturam, há dois controles de volume: Som do vídeo e Música. Se o seu navegador não deixar o app mudar o volume da música, aparece um aviso e vale o volume do aparelho. Ao publicar uma foto, colagem ou vídeo com música, o app também gera uma versão com a música (e a faixa, se você escolheu) para a organização guardar no Drive; por isso a publicação pode levar até uns 15 segundos a mais e não deve ser fechada nesse tempo."],
      ["Como ouço as músicas do feed?", "Toque no botão ♪ Música no alto do feed, ou em qualquer capa ou faixa de música. A partir daí a música acompanha a publicação que está na tela: quando o topo da próxima publicação chega ao meio da tela, toca a música dela, e se ela não tiver música, para. Toque de novo para desligar. Quando você sai do app ou troca de aba, a música para sozinha."],
      ["Posso ver a publicação em tela cheia?", "Sim. Toque na foto, no boomerang ou no vídeo para abrir em tela cheia. Toque fora, no ✕ ou use o voltar para fechar. Segurar o dedo na foto não abre nenhum menu, e não dá para salvar as publicações dos outros por ali. Se a publicação tiver música, ela toca em tela cheia mesmo com a música do feed desligada; ao voltar ao feed, a música fica como estava antes."],
      ["O que é boomerang?", "É um vídeo bem curtinho que vai e volta, sem som. Na câmera, toque em BOOMERANG embaixo do botão grande e depois no botão para gravar. Fique parado e se mexa um pouco: fica mais engraçado."],
      ["Como mudo entre câmera da frente e de trás?", "Toque no botão de setas no canto de cima, à direita da câmera. A câmera da frente fica espelhada, como no espelho. A de trás mostra do jeito real."],
      ["Como uso o flash?", "Toque no raio no topo da câmera (ele fica destacado quando está ligado). O flash só age quando precisa: em ambiente claro ele não acende (a câmera avisa), e no meio-termo ele é mais fraco. Na câmera da frente o brilho do celular regula a força do flash (há uma dica discreta na tela), e a tela fica branca por cerca de 1,5 segundo (fique olhando para a câmera até a foto sair) na hora da foto (ou vira uma moldura clara no boomerang); na de trás, no Android, a foto usa o flash de verdade do aparelho (ou a lanterna, se ele não tiver)  e a foto só é tirada depois que a câmera se ajusta à luz, então segure firme por um instante. Para render o máximo, deixe o brilho do celular alto."],
      ["O ambiente está escuro, o que fazer?", "A câmera do app mostra a imagem como o aparelho entrega, sem clarear por software (para ficar fiel à câmera do celular). Por isso, no escuro, ela fica como a câmera do seu celular ficaria. Ligue o flash (raio), fique perto de alguma luz e segure o celular firme. Na câmera de trás do Android, sem filtro, a foto sai pela câmera do próprio aparelho, com o flash de verdade e o modo noturno dele, se tiver. Para a melhor qualidade possível, use também o botão Nativa (veja abaixo)."],
      ["O que é o botão Nativa?", "Fica à esquerda do botão grande, no modo Foto. Ele abre a câmera do próprio celular, com o flash de verdade e a qualidade total do aparelho. É a melhor opção no escuro, principalmente na câmera de trás do iPhone, que não tem flash no app. A foto sai sem filtros e sem efeitos. Depois de tirar, ela aparece na tela de revisão e você publica como qualquer outra."],
      ["Posso tirar a foto com o celular deitado?", "Pode. O app percebe como você segura o celular (em pé, deitado para um lado ou para o outro, ou de cabeça para baixo) e salva a foto do lado certo. Fotos deitadas aparecem no feed num cartão mais largo, com o fundo preenchido. No iPhone, aceite quando o Safari pedir acesso a movimento e orientação; sem isso o app não sabe de que lado você está segurando."],
      ["Como uso os filtros?", "Antes: na câmera, toque em Filtros, na lateral direita, deslize a fileira e toque no que quiser; Original fica sem filtro. Depois: na tela de visualização (depois de tirar ou gravar, ou ao abrir um rascunho) toque em Filtros (o mesmo botão da câmera, na lateral) para abrir a fileira de filtros, que aparece embaixo dos botões, nunca acima de Publicar para qualquer foto, boomerang ou vídeo. Em foto o filtro aparece na hora; em boomerang e vídeo o app regrava o arquivo com o filtro, o que leva o tempo do próprio vídeo (aparece a porcentagem) e mantém o som. Escolha Original para voltar ao que foi gravado. Se a foto da câmera de trás (Android) sair pela câmera do aparelho, o filtro é aplicado por cima dela."],
      ["Posso usar fotos da galeria?", "Não. Só valem fotos e vídeos feitos na hora, dentro do app ou pelo botão Nativa, para o feed ser só de registros da formatura."],
    ],
  },
  {
    title: "Colagens",
    items: [
      ["Como faço uma colagem?", "Toque em Colagens na barra de baixo e escolha um modelo. Vai aparecer a forma da colagem com os quadros vazios. Toque no quadro onde você quer a foto e escolha: tirar uma foto agora ou usar uma das suas fotos de Meus cliques. A colagem também aceita música: use Adicionar música embaixo da colagem, escolha como ela aparece e arraste a capa ou a faixa para onde quiser. O app centraliza o rosto sozinho em cada quadro. Para ajustar na mão, toque na foto já colocada: arraste para mover, use dois dedos ou a barra para aproximar, ou toque em Centralizar no rosto. Em Trocar ou tirar esta foto você escolhe outra. Quando todos os quadros estiverem preenchidos, publique."],
      ["Posso trocar uma foto depois de colocar?", "Pode. Toque no quadro de novo e escolha outra foto ou esvazie o quadro. O botão Recomeçar limpa tudo."],
      ["Posso mudar a cor da colagem?", "Sim. Embaixo da colagem há quatro cores: Noite, Ouro, Creme e Preto. A mudança aparece na hora."],
      ["Quero deixar para publicar depois.", "Use Salvar sem publicar. A colagem vai para Meus cliques, na parte de rascunhos."],
    ],
  },
  {
    title: "Meus cliques e rascunhos",
    items: [
      ["O que tem em Meus cliques?", "Tudo o que você publicou e os rascunhos que guardou. Só você pode baixar o original das suas fotos."],
      ["O que são rascunhos?", "São fotos e colagens guardadas sem publicar. Ficam só neste aparelho. Toque em Publicar para abrir a tela de visualização: lá você pode colocar música e, filtros, e depois publicar ou Salvar alterações no rascunho. Também dá para Baixar ou Excluir.  Elas aparecem também na hora de montar uma colagem, em Minhas fotos."],
      ["Os rascunhos podem sumir?", "Sim, se você limpar os dados do navegador ou trocar de aparelho. Se uma foto for importante, publique ou baixe."],
    ],
  },
  {
    title: "Feed e curtidas",
    items: [
      ["Como curto uma publicação?", "Toque no coração da publicação. Toque de novo para tirar a curtida."],
      ["Posso mudar o jeito de ver o feed?", "Pode. No alto do feed há dois botões: um mostra as publicações grandes, outro mostra em grade, com mais fotos de uma vez."],
      ["As publicações novas aparecem sozinhas?", "Sim. O feed se atualiza sozinho, quando alguém publica e quando você volta para o app. Para forçar, toque no botão de setas redondas no topo."],
    ],
  },
  {
    title: "Perfil e avisos",
    items: [
      ["Como mudo meu ícone de perfil?", "Toque em Perfil, na barra de baixo, e depois em Editar ícone, logo abaixo do seu ícone. Abre um card com a prévia grande, que muda na hora conforme você escolhe. O padrão é a inicial do seu nome. Você escolhe entre Uma inicial, Duas iniciais (a do primeiro e a do segundo nome) ou Desenho (capelo, coração, coroa, estrela, diploma, troféu, taça, medalha, joia, fones ou foto). Nas letras, também escolhe a fonte. Em qualquer opção você escolhe a cor da letra ou do desenho e a cor do fundo, e todas as cores podem ser combinadas. Toque em Salvar: o ícone muda ao lado do seu nome em todas as publicações, inclusive nas antigas, na hora."],
      ["Como troco meu nome?", "Toque no seu nome no topo ou em Perfil, na barra de baixo. Escreva o novo nome e toque em Salvar nome. O novo nome aparece também nas publicações que você já fez."],
      ["Como recebo avisos?", "Em Perfil, ligue Curtidas, para saber quando curtirem uma foto sua, e Novas publicações, para saber quando alguém postar, e permita as notificações. Os avisos aparecem no celular, fora do app, como qualquer notificação, mesmo com o app fechado."],
      ["O que é a bolinha em Meus cliques?", "Quando chegam curtidas novas nas suas publicações, aparece uma bolinha em destaque em Meus cliques. Ela some assim que você abre essa aba (ou toca no aviso do celular). Dentro do app não aparece nenhum outro aviso na tela."],
      ["Onde vejo quantas curtidas recebi?", "Em Perfil, no topo, aparecem o número de publicações e o total de curtidas recebidas."],
    ],
  },
  {
    title: "Deu problema?",
    items: [
      ["A câmera não abre.", "Libere a câmera para este site: toque no cadeado ao lado do endereço, procure Câmera e escolha Permitir. Depois recarregue a página. No iPhone, use o Safari. Feche outros apps que estejam usando a câmera, como chamadas de vídeo."],
      ["A câmera abre devagar.", "Na primeira vez ela demora um pouco mais, porque o app prepara a câmera. Boa luz e internet ajudam. Se ficar travada, feche a câmera e abra de novo."],
      ["A foto saiu muito clara ou muito escura.", "O app não altera a luz: vale a exposição do próprio celular. Se saiu escura, ligue o flash (raio) ou chegue perto de uma luz. O flash só acende quando o ambiente está escuro; se saiu clara demais, desligue o flash. A câmera pode levar um instante a mais para abrir porque pede a melhor qualidade do aparelho."],
      ["Não consigo publicar.", "Veja se está com internet. Se der erro, toque em tentar de novo: a foto continua guardada e não se perde. Você também pode usar Salvar sem publicar e publicar mais tarde."],
      ["Publiquei, mas não vejo no feed.", "Volte para a aba Feed. Se ainda não aparecer, feche e abra o app. Também confira em Meus cliques."],
      ["Os avisos não chegam.", "Em Perfil, confira se os botões estão ligados e se o navegador deixou as notificações. No iPhone, os avisos só funcionam se o app estiver adicionado à tela inicial."],
      ["O app não atualizou.", "Toque no botão de setas redondas no topo (ou em Atualizar o app agora, em Perfil). Ele busca a versão mais nova e recarrega. Uma bolinha em destaque no botão avisa quando tem versão nova. Se mesmo assim nada mudar, feche o app por completo (deslize para fora na lista de apps) e abra de novo."],
      ["No iPhone, o app pediu meu nome de novo.", "O app da tela inicial do iPhone guarda os dados separados do Safari. Por isso, no iPhone, adicione o app à tela inicial primeiro e escreva seu nome só ao abrir pelo ícone. Se você já tinha entrado no Safari, o ícone novo costuma trazer seu nome sozinho; se pedir, é só escrever de novo. Fotos publicadas antes de instalar ficam no nome antigo."],
      ["Como coloco o app na tela inicial?", "No Android, toque em Adicionar à tela inicial no cartão que aparece ao entrar (ou no menu ⋮ do navegador). No iPhone, abra no Safari, toque em Compartilhar, depois em Adicionar à Tela de Início e em Adicionar. Assim o app abre em tela cheia e recebe os avisos."],
    ],
  },
];

export function openHelp({ onTour = () => {} } = {}) {
  const root = document.createElement("div");
  root.className = "profile-screen help-screen";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Ajuda e dúvidas");
  root.innerHTML = `
    <header class="profile-head">
      <button class="round-btn" type="button" data-close aria-label="Fechar">${icons.close}</button>
      <strong>Ajuda</strong>
      <span style="width:2.9rem"></span>
    </header>
    <div class="profile-body">
      <p class="panel-note" style="font-size:1rem">Tudo sobre o app, passo a passo. Toque em uma pergunta para ver a resposta.</p>
      <button class="btn btn-primary" type="button" data-tour>Ver o tutorial rápido</button>
      ${sections.map(section => `
        <section class="panel">
          <h2>${escapeHtml(section.title)}</h2>
          ${section.items.map(([question, answer]) => `<details class="faq"><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join("")}
        </section>`).join("")}
    </div>`;
  document.body.appendChild(root);
  document.documentElement.style.overflow = "hidden";
  const close = () => {
    root.remove();
    document.documentElement.style.overflow = "";
    document.removeEventListener("keydown", onKey);
  };
  const onKey = event => { if (event.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  root.querySelector("[data-close]").addEventListener("click", close);
  root.querySelector("[data-tour]").addEventListener("click", () => { close(); onTour(); });
  return { close };
}
