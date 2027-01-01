/*
  Biblioteca de músicas: seções montadas a partir do que os rankings do Spotify e do Deezer mostram
  (retrospectiva 2026 do Spotify Brasil, Top Brasil do Deezer de 2025 e 2026) e de clássicos de sempre.
  Uma seção é uma playlist pública do Deezer (`playlist`) ou uma lista de "Artista | Música" (`picks`),
  que o servidor procura no Deezer na hora e guarda por algumas horas. O que o Deezer não achar é ignorado.
  Para mudar a biblioteca, é só editar esta lista.
*/

export const SECTIONS = [
  { key: "alta", label: "Em alta no Brasil", playlist: 3993712262, fallback: 14590090081 },
  { key: "spotify2026", label: "Mais ouvidas de 2026", picks: [
    "Panda | Eu Te Seguro", "DJ Japa NK | Posso Até Não Te Dar Flores", "MC Ryan SP | Diário de um Cafajeste",
    "Zé Neto & Cristiano | Cadeira Cativa", "Grupo Menos É Mais | P do Pecado", "Felipe e Rodrigo | Ignora",
    "DJ Japa NK | Amo Minha Favela", "Jeninho | Peão Todo Tatuado", "BTS | SWIM", "Djo | End of Beginning",
    "Gusttavo Lima | Vagabundo", "Henrique & Juliano | Manifesto Musical", "Panda | 12 Horas",
  ] },
  { key: "top2025", label: "Top Brasil 2025", playlist: 14590090081 },
  { key: "sertanejo", label: "Sertanejo", picks: [
    "Henrique & Juliano | Vai Vendo", "Jorge & Mateus | Tem Amor, Tem Volta", "Marília Mendonça | Leão", "Marília Mendonça | Infiel",
    "Gusttavo Lima | Balada", "Gusttavo Lima | Bloqueado", "Luan Santana | Meteoro", "Luan Santana | Chuva de Arroz",
    "Zé Neto & Cristiano | Largado às Traças", "Israel & Rodolffo | Bombonzinho", "Michel Teló | Ai Se Eu Te Pego",
    "Maiara & Maraisa | 10%", "Simone Mendes | Erro Gostoso", "Ana Castela | Pipoco", "Jorge & Mateus | Sosseguei",
    "Bruno & Marrone | Dormi na Praça", "Chitãozinho & Xororó | Evidências", "Fernando & Sorocaba | Bala de Prata",
    "Matheus & Kauan | Vou Tomar um Remédio", "Israel & Rodolffo | Ela Tem Meu Jeito",
  ] },
  { key: "funk", label: "Funk", picks: [
    "MC Ryan SP | Ela Ama Tudo", "Pedro Sampaio | Dançarina", "Anitta | Envolver", "Anitta | Vai Malandra", "Ludmilla | Verdinha",
    "MC Kevinho | Olha a Explosão", "Mc Menor HR | Evoque Prata", "MC Hariel | Pode Me Chamar", "DJ Japa NK | Famosinha",
    "Pedro Sampaio | Jet Ski", "Pedro Sampaio | Sequência Feiticeira", "Melody | Bum Bum Tam Tam", "MC Fioti | Bum Bum Tam Tam",
    "Anitta | Bang", "MC Livinho | Fazer Falta", "Ludmilla | Cheguei", "Lexa | Sem Moral", "Mc Cabelinho | Vem Fazer Amor",
  ] },
  { key: "pagode", label: "Pagode", picks: [
    "Grupo Menos É Mais | Lapada Dela", "Turma do Pagode | Desobedeço", "Sorriso Maroto | Perdas e Danos", "Thiaguinho | Falta Você",
    "Thiaguinho | Tá Escrito", "Ferrugem | Pra Sempre", "Péricles | Até Que Durou", "Revelação | Tá Vendo Aquela Lua",
    "Exaltasamba | Eu E Você", "Belo | Se Eu Fosse Você", "Dilsinho | Péssimo Negócio", "Menos É Mais | Coração Partido",
    "Ludmilla | Numanice", "Pixote | Nossa Conversa", "Raça Negra | É Tarde Demais", "Zeca Pagodinho | Deixa a Vida Me Levar",
    "Grupo Revelação | Deixa Acontecer", "Sorriso Maroto | Sinais",
  ] },
  { key: "pop", label: "Pop internacional", picks: [
    "Sabrina Carpenter | Espresso", "Sabrina Carpenter | Please Please Please", "Billie Eilish | BIRDS OF A FEATHER",
    "Chappell Roan | Good Luck, Babe!", "Lady Gaga | Die With A Smile", "ROSÉ | APT.", "Taylor Swift | Cruel Summer",
    "Dua Lipa | Houdini", "Tate McRae | greedy", "The Weeknd | Blinding Lights", "Harry Styles | As It Was",
    "Olivia Rodrigo | vampire", "Miley Cyrus | Flowers", "Bad Bunny | DtMF", "Charli xcx | Von dutch", "Teddy Swims | Lose Control",
    "Shaboozey | A Bar Song (Tipsy)", "Benson Boone | Beautiful Things", "Gracie Abrams | That's So True", "Alex Warren | Ordinary",
    "Ariana Grande | we can't be friends", "Doja Cat | Say So", "SZA | Kill Bill", "Bruno Mars | That's What I Like",
  ] },
  { key: "classicos_int", label: "Clássicos internacionais", picks: [
    "Queen | Bohemian Rhapsody", "Queen | Don't Stop Me Now", "Michael Jackson | Billie Jean", "Whitney Houston | I Wanna Dance with Somebody",
    "Journey | Don't Stop Believin'", "a-ha | Take On Me", "Bon Jovi | Livin' on a Prayer", "Guns N' Roses | Sweet Child O' Mine",
    "Backstreet Boys | I Want It That Way", "Britney Spears | ...Baby One More Time", "Destiny's Child | Survivor", "Beyoncé | Crazy in Love",
    "OutKast | Hey Ya!", "Usher | Yeah!", "The Killers | Mr. Brightside", "Coldplay | Viva La Vida", "Rihanna | Umbrella",
    "Lady Gaga | Just Dance", "Black Eyed Peas | I Gotta Feeling", "Shakira | Hips Don't Lie", "Mark Ronson | Uptown Funk",
    "Pharrell Williams | Happy", "ABBA | Dancing Queen", "Earth, Wind & Fire | September", "Bee Gees | Stayin' Alive",
    "Survivor | Eye of the Tiger", "Toto | Africa", "Cyndi Lauper | Girls Just Want to Have Fun", "Madonna | Like a Prayer",
    "Prince | Purple Rain", "Oasis | Wonderwall", "Nirvana | Smells Like Teen Spirit", "Avril Lavigne | Complicated",
    "Linkin Park | In the End", "Evanescence | Bring Me To Life", "Kelly Clarkson | Since U Been Gone", "Amy Winehouse | Rehab",
  ] },
  { key: "classicos_br", label: "Clássicos brasileiros", picks: [
    "Legião Urbana | Tempo Perdido", "Legião Urbana | Pais e Filhos", "Cazuza | Exagerado", "Titãs | Epitáfio", "Paralamas do Sucesso | Meu Erro",
    "Barão Vermelho | Pro Dia Nascer Feliz", "Skank | Tanto", "Jota Quest | Dias Melhores", "Charlie Brown Jr. | Só os Loucos Sabem",
    "Charlie Brown Jr. | Proibida pra Mim", "Engenheiros do Hawaii | Infinita Highway", "Capital Inicial | Primeiros Erros",
    "Raul Seixas | Maluco Beleza", "Rita Lee | Lança Perfume", "Tim Maia | Do Leme ao Pontal", "Jorge Ben Jor | Mas Que Nada",
    "Djavan | Oceano", "Caetano Veloso | Sozinho", "Gilberto Gil | Andar com Fé", "Marisa Monte | Ainda Bem", "Lulu Santos | Como uma Onda",
    "Los Hermanos | Anna Júlia", "O Rappa | Minha Alma", "Cidade Negra | A Sombra da Maldade", "Nando Reis | All Star",
    "Tribalistas | Já Sei Namorar", "Roupa Nova | Dona", "Sandy & Junior | Quando Você Passa", "Ivete Sangalo | Poeira", "Chico Buarque | Construção",
  ] },
  { key: "formatura", label: "Formatura e despedida", picks: [
    "Green Day | Good Riddance (Time of Your Life)", "Vitamin C | Graduation (Friends Forever)", "Legião Urbana | Pais e Filhos",
    "Queen | We Are The Champions", "Europe | The Final Countdown", "Survivor | Eye of the Tiger", "Wiz Khalifa | See You Again",
    "Sia | Unstoppable", "Coldplay | Fix You", "Ed Sheeran | Photograph", "Anavitória | Trevo (Tu)", "Lulu Santos | Tempos Modernos",
    "Charlie Brown Jr. | Dias de Luta, Dias de Glória", "Jota Quest | Dias Melhores", "Titãs | Epitáfio", "Skank | Resposta",
    "Engenheiros do Hawaii | Era um Garoto Que Como Eu Amava os Beatles e os Rolling Stones", "Simple Plan | Perfect",
    "Nickelback | Photograph", "Oasis | Don't Look Back in Anger", "Bon Jovi | It's My Life", "Kelly Clarkson | Stronger",
    "Katy Perry | Firework", "Lady Gaga | Born This Way", "Imagine Dragons | Believer", "Kelly Clarkson | Breakaway",
  ] },
  { key: "festa", label: "Festa e pista", picks: [
    "Alok | Hear Me Now", "Calvin Harris | Summer", "David Guetta | Titanium", "Avicii | Wake Me Up", "Swedish House Mafia | Don't You Worry Child",
    "Martin Garrix | Animals", "Kygo | Firestone", "Tiësto | The Business", "Vintage Culture | Hold Me", "Alok | Ocean", "Dua Lipa | Levitating",
    "Jax Jones | You Don't Know Me", "Clean Bandit | Rather Be", "Daft Punk | One More Time", "Calvin Harris | This Is What You Came For",
    "Rihanna | We Found Love", "LMFAO | Party Rock Anthem", "Pitbull | Give Me Everything", "Flo Rida | Low", "Jason Derulo | Don't Wanna Go Home",
  ] },
  { key: "rap", label: "Rap e trap", picks: [
    "Racionais MC's | Vida Loka", "Emicida | Levanta e Anda", "Sabotage | Rap é Compromisso", "Matuê | Máquina do Tempo", "Djonga | Leão",
    "Filipe Ret | Ritual", "Orochi | Bota Pra Tocar", "Travis Scott | SICKO MODE", "Kendrick Lamar | Not Like Us", "Drake | God's Plan",
    "Eminem | Lose Yourself", "Post Malone | Circles", "Kendrick Lamar | HUMBLE.", "Tyler, The Creator | See You Again",
  ] },
];

export const SECTION_KEYS = new Set(SECTIONS.map(s => s.key));
