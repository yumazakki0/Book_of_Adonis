/* ==========================================================================
   ADONIS – civilizacoes.js
   Visualizador de civilizações (aba "Civilizações e cultura" do mundo.html).
   Para adicionar uma civilização: copie um objeto da lista CIVILIZACOES e preencha.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- DADOS ----------
     fundo / arte: { tipo: 'imagem' | 'video', src: '...', poster: '...' (só vídeo) }
       fundo = fundo da página inteira da civilização · arte = painel grande à esquerda
     Pode deixar fundo, arte, simbolo, globo ou cidades de fora: o que faltar simplesmente não aparece. */
  const CIVILIZACOES = [
    {
      nome: 'Plataforma Central',
      subtitulo: 'Registro geopolítico • Stellia',
      selo: 'Registro ativo',
      frase: '',
      simbolo: 'img/civilizacoes/plataforma-central-simbolo.png',
      fundo: { tipo: 'imagem', src: 'img/civilizacoes/plataforma-central-fundo.jpg' },
      arte:  { tipo: 'imagem', src: 'img/civilizacoes/plataforma-central-arte.jpg' },
      globo: 'img/civilizacoes/plataforma-central-globo.png',
      cidades: [],
      dados: [
        ['especie', 'Espécie predominante', 'Stellians'],
        ['outras',  'Outras espécies', 'Elydrins e outras raças transferidas, presentes em menor proporção'],
        ['governo', 'Governo', 'Governanta Suprema Kallisto e Conselho'],
        ['sede',    'Administração', 'Sede central do governo de Stellia'],
        ['povo',    'População', 'Predominantemente composta por militares'],
      ],
      localizacao: [
        'Situada no centro geográfico de Stellia, a Plataforma Central ocupa uma região estratégica, reconhecida pela abundância de recursos minerais e pela integração entre natureza e tecnologia.',
        'Seu território apresenta extensas áreas de vegetação, grandes reservas de água e formações naturais que coexistem com uma infraestrutura altamente desenvolvida. Entre suas construções, destacam-se os grandes arranha-céus tecnológicos, equipados com telões em seus topos, que compõem a paisagem urbana da região.',
      ],
      historia: [
        'Considerada a mais importante das plataformas de Stellia, a Plataforma Central concentra o núcleo administrativo e político do planeta. É nela que residem os governantes e onde são estabelecidas as principais determinações que orientam as demais plataformas, incluindo ordens, decisões e mudanças na organização do território.',
        'Sua escolha como sede do governo remonta aos primeiros períodos de estabelecimento da estrutura governamental no planeta. Muitos cronos atrás, a região foi selecionada tanto por sua posição estratégica, que proporcionava maior segurança aos governantes, quanto pela abundância de recursos minerais em seu entorno.',
        'Desde então, consolidou-se como o principal centro de poder de Stellia. Sua população, composta em grande parte por militares, contribui para a manutenção de sua estrutura política e defensiva.',
        'Mesmo diante de sua importância estratégica, a Plataforma Central é reconhecida como a região mais pacífica do planeta fora das barreiras de proteção, apresentando condições de vida marcadas pela estabilidade, harmonia e abundância.',
      ],
      cultura: [
        'A cultura da Plataforma Central é profundamente marcada pela devoção a diferentes divindades. A cultuação aos deuses faz parte da vida cotidiana de seus habitantes, manifestando-se por meio de oferendas, celebrações e festividades tradicionais.',
        'A hierarquia também ocupa um papel importante na organização social, refletindo a influência das estruturas governamentais e militares sobre a sociedade.',
        'A vida cotidiana apresenta uma relação ativa com a Nir, enquanto as tradições religiosas e os costumes coletivos permanecem presentes na identidade cultural de seus habitantes.',
      ],
    },
  ];

  /* ---------- UTILITÁRIOS ---------- */
  const root = document.getElementById('civ-app');
  if (!root) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const ICONS = {
    especie: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>',
    outras:  '<circle cx="9" cy="9" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M3 19c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.2c3 .2 6 1.3 6 4.8"/>',
    governo: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    sede:    '<path d="M5 21V6l7-3 7 3v15M9 9h2M13 9h2M9 13h2M13 13h2M10 21v-4h4v4"/>',
    povo:    '<circle cx="12" cy="7" r="3"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/><path d="M7 20c0-3 2.2-5 5-5s5 2 5 5M1.5 19c0-2.4 1.6-4 4-4M22.5 19c0-2.4-1.6-4-4-4"/>',
    geral:   '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  };
  const icon = (name) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'civ__icon');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || ICONS.geral;
    return s;
  };

  // Imagem ou vídeo; se o arquivo não existir, o elemento some e fica só o fundo padrão.
  const media = (cfg, cls) => {
    if (!cfg || !cfg.src) return null;
    let m;
    if (cfg.tipo === 'video') {
      m = document.createElement('video');
      m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = !reduceMotion;
      m.setAttribute('muted', ''); m.setAttribute('playsinline', '');
      if (cfg.poster) m.poster = cfg.poster;
      m.src = cfg.src;
      m.addEventListener('error', () => m.remove());
    } else {
      m = document.createElement('img');
      m.alt = ''; m.loading = 'lazy'; m.src = cfg.src;
      m.addEventListener('error', () => m.remove());
    }
    m.className = cls;
    return m;
  };

  const card = (cls, titulo) => {
    const s = el('section', 'civ__card ' + cls);
    if (titulo) s.appendChild(el('h4', 'civ__h', titulo));
    return s;
  };

  /* ---------- JANELA "VER MAIS" ---------- */
  const buildModal = (c) => {
    const overlay = el('div', 'civ__modal');
    overlay.hidden = true;
    const box = el('div', 'civ__modal-box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', c.nome);

    const top = el('div', 'civ__modal-top');
    const t = el('div', 'civ__modal-titles');
    t.appendChild(el('strong', 'civ__modal-title', c.nome));
    t.appendChild(el('span', 'civ__modal-sub', c.subtitulo));
    const close = el('button', 'btn btn--ghost btn--small', 'Fechar');
    close.type = 'button';
    top.append(t, close);

    const abas = [
      ['1. Dados gerais', 'dados'],
      ['2. Localização', 'localizacao'],
      ['3. História', 'historia'],
      ['4. Cultura e costumes', 'cultura'],
    ];
    const tabs = el('div', 'tabs civ__tabs');
    tabs.setAttribute('role', 'tablist');
    const body = el('div', 'civ__modal-body');

    const painel = (chave) => {
      const p = el('div', 'civ__panel');
      if (chave === 'dados') {
        const dl = el('dl', 'civ__dl');
        c.dados.forEach(([, k, v]) => {
          const row = el('div');
          row.append(el('dt', null, k), el('dd', null, v));
          dl.appendChild(row);
        });
        p.appendChild(dl);
      } else {
        (c[chave] || []).forEach((tx) => p.appendChild(el('p', null, tx)));
      }
      return p;
    };

    const buttons = abas.map(([label, chave], i) => {
      const b = el('button', 'tabs__btn', label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      const p = painel(chave);
      p.hidden = i !== 0;
      b.setAttribute('aria-selected', String(i === 0));
      b.addEventListener('click', () => {
        buttons.forEach((x, j) => x.setAttribute('aria-selected', String(j === i)));
        [...body.children].forEach((q, j) => { q.hidden = j !== i; });
      });
      tabs.appendChild(b);
      body.appendChild(p);
      return b;
    });

    box.append(top, tabs, body);
    overlay.appendChild(box);

    let opener = null;
    const open = (from) => { opener = from; overlay.hidden = false; document.body.style.overflow = 'hidden'; close.focus(); };
    const shut = () => { overlay.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
    close.addEventListener('click', shut);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) shut(); });
    overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    return { overlay, open, shut };
  };

  /* ---------- MONTAGEM DE UMA CIVILIZAÇÃO ---------- */
  let atual = 0;
  let modalAberto = null;

  const render = (i) => {
    const c = CIVILIZACOES[i];
    if (modalAberto) modalAberto.shut();
    root.textContent = '';

    // Fundo (imagem ou vídeo) + véu escuro para o texto continuar legível
    const bg = el('div', 'civ__bg');
    const mBg = media(c.fundo, 'civ__bg-media');
    if (mBg) bg.appendChild(mBg);
    root.append(bg, el('div', 'civ__veil'));

    // Navegação entre civilizações
    const nav = el('nav', 'civ__nav');
    nav.setAttribute('aria-label', 'Civilizações');
    const prev = el('button', 'btn btn--ghost btn--small', '← Anterior');
    const next = el('button', 'btn btn--ghost btn--small', 'Próxima →');
    prev.type = next.type = 'button';
    prev.disabled = next.disabled = CIVILIZACOES.length < 2;
    prev.addEventListener('click', () => go(atual - 1));
    next.addEventListener('click', () => go(atual + 1));
    const chips = el('div', 'civ__chips');
    CIVILIZACOES.forEach((x, k) => {
      const b = el('button', 'civ__chip', x.nome);
      b.type = 'button';
      if (k === i) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => go(k));
      chips.appendChild(b);
    });
    nav.append(prev, chips, next);

    const layout = el('div', 'civ__layout');

    // Arte à esquerda
    const arte = el('figure', 'civ__art');
    const mArte = media(c.arte, 'civ__art-media');
    if (mArte) arte.appendChild(mArte);

    // Cabeçalho
    const head = el('header', 'civ__head');
    if (c.simbolo) {
      const s = el('img', 'civ__symbol');
      s.alt = ''; s.src = c.simbolo;
      s.addEventListener('error', () => s.remove());
      head.appendChild(s);
    }
    const titles = el('div', 'civ__titles');
    const h = el('h3', 'civ__title', c.nome);
    titles.append(h, el('p', 'civ__sub', c.subtitulo));
    head.appendChild(titles);
    const side = el('div', 'civ__headside');
    if (c.selo) side.appendChild(el('span', 'civ__badge', c.selo));
    if (c.frase) side.appendChild(el('blockquote', 'civ__quote', c.frase));
    head.appendChild(side);

    // Dados gerais
    const info = card('civ__info');
    c.dados.forEach(([ic, k, v]) => {
      const row = el('div', 'civ__row');
      row.appendChild(icon(ic));
      const tx = el('div');
      tx.append(el('span', 'civ__k', k), el('strong', 'civ__v', v));
      row.appendChild(tx);
      info.appendChild(row);
    });

    // Localização
    const loc = card('civ__loc', 'Localização');
    const locWrap = el('div', 'civ__loc-body');
    if (c.globo) {
      const g = el('img', 'civ__globe');
      g.alt = ''; g.loading = 'lazy'; g.src = c.globo;
      g.addEventListener('error', () => g.remove());
      locWrap.appendChild(g);
    }
    locWrap.appendChild(el('p', null, (c.localizacao || [])[0] || ''));
    loc.appendChild(locWrap);

    // História e cultura (primeiro parágrafo; o resto fica no "Ver mais")
    const hist = card('civ__hist', 'História');
    hist.appendChild(el('p', null, (c.historia || [])[0] || ''));
    const cult = card('civ__cult', 'Cultura e costumes');
    cult.appendChild(el('p', null, (c.cultura || [])[0] || ''));

    // Cidades (opcional) + botão Ver mais
    const more = el('div', 'civ__more');
    if (c.cidades && c.cidades.length) {
      const cid = card('civ__cities', 'Principais cidades');
      const ul = el('ul');
      c.cidades.forEach((n) => ul.appendChild(el('li', null, n)));
      cid.appendChild(ul);
      more.appendChild(cid);
    }
    const ver = el('button', 'btn civ__ver', 'Ver mais');
    ver.type = 'button';
    more.appendChild(ver);

    layout.append(arte, head, info, loc, hist, cult, more);
    root.append(nav, layout);

    const modal = buildModal(c);
    root.appendChild(modal.overlay);
    ver.addEventListener('click', () => modal.open(ver));
    modalAberto = modal;
  };

  const go = (k) => {
    const n = CIVILIZACOES.length;
    atual = ((k % n) + n) % n;
    if (reduceMotion) { render(atual); return; }
    root.classList.add('is-changing');
    setTimeout(() => { render(atual); root.classList.remove('is-changing'); }, 180);
  };

  root.addEventListener('keydown', (e) => {
    if (CIVILIZACOES.length < 2 || (modalAberto && !modalAberto.overlay.hidden)) return;
    if (e.key === 'ArrowLeft') go(atual - 1);
    if (e.key === 'ArrowRight') go(atual + 1);
  });

  render(0);
})();
