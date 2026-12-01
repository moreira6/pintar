(() => {
  'use strict';

  // ---------- Configuração ----------
  const W = 1200, H = 900;           // tamanho interno da folha
  const LIMITE_DESFAZER = 15;
  const BARREIRA = 110;              // transparência acima da qual o contorno vira "parede" do balde

  const CORES = [
    '#e53935', '#b71c1c', '#ff7043', '#ffca28',
    '#fff59d', '#9ccc65', '#2e9e4f', '#1b5e20',
    '#4dd0e1', '#1e88e5', '#7e57c2', '#f48fb1',
    '#8d6e63', '#ffcc9c', '#b0bec5', '#455a64',
    '#000000', '#ffffff',
  ];
  const TAMANHOS = [6, 14, 26, 44];

  const PAGINAS = [
    { id: 'noel',    nome: 'Noel e gatinho',      tipo: 'img',   src: IMG_NOEL },
    { id: 'turma',   nome: 'Enfeitando a árvore', tipo: 'img',   src: IMG_TURMA },
    { id: 'arvore',  nome: 'Árvore de Natal',     tipo: 'vetor', itens: ORIGINAIS.arvore },
    { id: 'boneco',  nome: 'Boneco de neve',      tipo: 'vetor', itens: ORIGINAIS.boneco },
    { id: 'presente',nome: 'Presente',            tipo: 'vetor', itens: ORIGINAIS.presente },
    { id: 'meia',    nome: 'Meia de Natal',       tipo: 'vetor', itens: ORIGINAIS.meia },
    { id: 'rena',    nome: 'Rena',                tipo: 'vetor', itens: ORIGINAIS.rena },
    { id: 'branco',  nome: 'Folha em branco',     tipo: 'branco' },
  ];

  // ---------- Elementos ----------
  const $ = (id) => document.getElementById(id);
  const tinta = $('tinta'), linhas = $('linhas'), folha = $('folha'), palco = $('palco');
  const anel = $('anel');
  tinta.width = linhas.width = W;
  tinta.height = linhas.height = H;
  const ctx = tinta.getContext('2d', { willReadFrequently: true });
  const lctx = linhas.getContext('2d', { willReadFrequently: true });

  // ---------- Estado ----------
  let cor = CORES[0];
  let tamIdx = 1;
  let ferramenta = 'pincel';         // 'pincel' | 'lapis' | ... | 'balde' | 'carimbo:estrela'
  let paginaAtual = null;
  let temContorno = false;
  let alfaContorno = new Uint8Array(W * H);
  let sujo = false;
  let escala = 1;
  const historico = [];
  const refazerPilha = [];
  const imagens = {};

  // ---------- Utilidades ----------
  const hexParaRgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const misturar = (hex, alvo, q) => {
    const [r, g, b] = hexParaRgb(hex);
    const f = (v) => Math.round(v + (alvo - v) * q);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  };
  const clarear = (hex, q) => misturar(hex, 255, q);
  const escurecer = (hex, q) => misturar(hex, 0, q);
  const rgba = (hex, a) => { const [r, g, b] = hexParaRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const rnd = (a, b) => a + Math.random() * (b - a);

  function disco(g, x, y, r, c) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, Math.max(r, 0.5), 0, Math.PI * 2);
    g.fill();
  }
  function linha(g, a, b, w, c) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  function passos(a, b, passo, fn) {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.floor(d / passo));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      fn(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    }
    return d;
  }
  function brilho(g, x, y, r, c) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.fill();
  }
  const copiarCanvas = (cv) => {
    const c = document.createElement('canvas');
    c.width = cv.width; c.height = cv.height;
    c.getContext('2d').drawImage(cv, 0, 0);
    return c;
  };

  // ---------- Pincéis ----------
  // Cada pincel recebe um contexto c = {g, cv, cor, tam} e o ponto inicial p,
  // e devolve { mover(a, b), fim() }.
  const FERR = {
    pincel: {
      nome: 'Pincel', anel: 1,
      iniciar(c, p) {
        disco(c.g, p.x, p.y, c.tam / 2, c.cor);
        return { mover(a, b) { linha(c.g, a, b, c.tam, c.cor); } };
      },
    },

    lapis: {
      nome: 'Lápis de cor', anel: 0.5,
      iniciar(c, p) {
        const w = Math.max(2, c.tam * 0.35);
        c.g.globalAlpha = 0.9;
        disco(c.g, p.x, p.y, w / 2, c.cor);
        c.g.globalAlpha = 1;
        return {
          mover(a, b) {
            const j = w * 0.4;
            c.g.globalAlpha = 0.9;
            linha(c.g, { x: a.x + rnd(-j, j), y: a.y + rnd(-j, j) }, { x: b.x + rnd(-j, j), y: b.y + rnd(-j, j) }, w, c.cor);
            c.g.globalAlpha = 0.5;
            linha(c.g, { x: a.x + rnd(-j, j), y: a.y + rnd(-j, j) }, { x: b.x + rnd(-j, j), y: b.y + rnd(-j, j) }, w * 0.7, c.cor);
            c.g.globalAlpha = 1;
          },
        };
      },
    },

    marcador: {
      nome: 'Canetinha', anel: 1.1,
      iniciar(c, p) {
        const base = copiarCanvas(c.cv);
        const camada = document.createElement('canvas');
        camada.width = c.cv.width; camada.height = c.cv.height;
        const cg = camada.getContext('2d');
        const w = c.tam * 1.1;
        const compor = () => {
          c.g.globalAlpha = 1;
          c.g.clearRect(0, 0, c.cv.width, c.cv.height);
          c.g.drawImage(base, 0, 0);
          c.g.globalAlpha = 0.55;
          c.g.drawImage(camada, 0, 0);
          c.g.globalAlpha = 1;
        };
        disco(cg, p.x, p.y, w / 2, c.cor);
        compor();
        return { mover(a, b) { linha(cg, a, b, w, c.cor); compor(); } };
      },
    },

    giz: {
      nome: 'Giz de cera', anel: 1.1,
      iniciar(c, p) {
        const grao = (x, y) => {
          const n = Math.ceil(c.tam * 0.8) + 4;
          c.g.fillStyle = c.cor;
          for (let i = 0; i < n; i++) {
            if (Math.random() < 0.2) continue;
            const ang = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * c.tam * 0.55;
            c.g.globalAlpha = rnd(0.55, 1);
            const s = rnd(1, 3.2);
            c.g.fillRect(x + Math.cos(ang) * r, y + Math.sin(ang) * r, s, s);
          }
          c.g.globalAlpha = 1;
        };
        grao(p.x, p.y);
        return { mover(a, b) { passos(a, b, 3, grao); } };
      },
    },

    spray: {
      nome: 'Spray', anel: 2.4,
      iniciar(c, p) {
        let atual = p;
        const borrifar = (x, y) => {
          const n = Math.ceil(c.tam * 1.6) + 6;
          const R = c.tam * 1.2;
          c.g.fillStyle = c.cor;
          for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const r = R * Math.sqrt(Math.random()) * Math.random() ** 0.35;
            c.g.globalAlpha = rnd(0.5, 1);
            c.g.fillRect(x + Math.cos(ang) * r, y + Math.sin(ang) * r, 1.6, 1.6);
          }
          c.g.globalAlpha = 1;
        };
        borrifar(p.x, p.y);
        const timer = setInterval(() => borrifar(atual.x, atual.y), 30);
        return {
          mover(a, b) { atual = b; passos(a, b, 6, borrifar); },
          fim() { clearInterval(timer); },
        };
      },
    },

    aquarela: {
      nome: 'Aquarela', anel: 2.4,
      iniciar(c, p) {
        const d = Math.ceil(c.tam * 2.6) + 4;
        const sprite = document.createElement('canvas');
        sprite.width = sprite.height = d;
        const sg = sprite.getContext('2d');
        const grad = sg.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2);
        grad.addColorStop(0, rgba(c.cor, 0.2));
        grad.addColorStop(0.6, rgba(c.cor, 0.1));
        grad.addColorStop(1, rgba(c.cor, 0));
        sg.fillStyle = grad;
        sg.fillRect(0, 0, d, d);
        const carimbar = (x, y) => c.g.drawImage(sprite, x - d / 2, y - d / 2);
        const passo = Math.max(2, c.tam * 0.2);
        carimbar(p.x, p.y);
        return { mover(a, b) { passos(a, b, passo, carimbar); } };
      },
    },

    arcoiris: {
      nome: 'Arco-íris', anel: 1,
      iniciar(c, p) {
        let matiz = rnd(0, 360);
        disco(c.g, p.x, p.y, c.tam / 2, `hsl(${matiz}, 90%, 55%)`);
        return {
          mover(a, b) {
            const d = Math.hypot(b.x - a.x, b.y - a.y);
            matiz = (matiz + d * 0.8) % 360;
            linha(c.g, a, b, c.tam, `hsl(${matiz}, 90%, 55%)`);
          },
        };
      },
    },

    purpurina: {
      nome: 'Purpurina', anel: 1.4,
      iniciar(c, p) {
        const cores = [c.cor, clarear(c.cor, 0.35), escurecer(c.cor, 0.25), '#ffd54f'];
        const espalhar = (x, y) => {
          const n = 2 + Math.round(c.tam / 12);
          for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * c.tam * 0.75;
            const px = x + Math.cos(ang) * r, py = y + Math.sin(ang) * r;
            const cc = cores[Math.floor(Math.random() * cores.length)];
            if (Math.random() < 0.35) brilho(c.g, px, py, rnd(4, 5 + c.tam * 0.25), cc);
            else disco(c.g, px, py, rnd(1, 2.6), cc);
          }
        };
        espalhar(p.x, p.y);
        return { mover(a, b) { passos(a, b, Math.max(4, c.tam * 0.35), espalhar); } };
      },
    },

    borracha: {
      nome: 'Borracha', anel: 1.6,
      iniciar(c, p) {
        const w = c.tam * 1.6;
        disco(c.g, p.x, p.y, w / 2, '#ffffff');
        return { mover(a, b) { linha(c.g, a, b, w, '#ffffff'); } };
      },
    },
  };
  const ORDEM_PINCEIS = ['pincel', 'lapis', 'marcador', 'giz', 'spray', 'aquarela', 'arcoiris', 'purpurina', 'borracha'];

  // ---------- Carimbos ----------
  const CARIMBOS = [
    { id: 'estrela', nome: 'Estrela' },
    { id: 'pinheiro', nome: 'Pinheiro' },
    { id: 'presente', nome: 'Presente' },
    { id: 'floco', nome: 'Floco de neve' },
    { id: 'sino', nome: 'Sino' },
    { id: 'coracao', nome: 'Coração' },
  ];

  function desenharCarimbo(g, tipo, x, y, r, c, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot || 0);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = '#222';
    g.fillStyle = c;
    const lw = Math.max(3, r * 0.07);
    g.lineWidth = lw;
    const poli = (pts) => {
      g.beginPath();
      pts.forEach(([px, py], i) => (i ? g.lineTo(px * r, py * r) : g.moveTo(px * r, py * r)));
      g.closePath();
      g.fill(); g.stroke();
    };
    switch (tipo) {
      case 'estrela': {
        const pts = [];
        for (let k = 0; k < 10; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const rr = k % 2 ? 0.45 : 1;
          pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
        }
        poli(pts);
        break;
      }
      case 'pinheiro': {
        g.fillStyle = '#8d5a2b';
        g.fillRect(-0.15 * r, 0.7 * r, 0.3 * r, 0.3 * r);
        g.strokeRect(-0.15 * r, 0.7 * r, 0.3 * r, 0.3 * r);
        g.fillStyle = c;
        poli([[0, -0.2], [1, 0.75], [-1, 0.75]]);
        poli([[0, -0.6], [0.78, 0.25], [-0.78, 0.25]]);
        poli([[0, -1], [0.55, -0.2], [-0.55, -0.2]]);
        break;
      }
      case 'presente': {
        g.fillStyle = c;
        g.fillRect(-0.8 * r, -0.25 * r, 1.6 * r, 1.05 * r);
        g.strokeRect(-0.8 * r, -0.25 * r, 1.6 * r, 1.05 * r);
        g.fillRect(-0.92 * r, -0.55 * r, 1.84 * r, 0.32 * r);
        g.strokeRect(-0.92 * r, -0.55 * r, 1.84 * r, 0.32 * r);
        g.fillStyle = '#ffd54f';
        g.fillRect(-0.13 * r, -0.55 * r, 0.26 * r, 1.35 * r);
        g.strokeRect(-0.13 * r, -0.55 * r, 0.26 * r, 1.35 * r);
        [-1, 1].forEach((s) => {
          g.beginPath();
          g.ellipse(s * 0.3 * r, -0.78 * r, 0.28 * r, 0.2 * r, s * -0.5, 0, Math.PI * 2);
          g.fill(); g.stroke();
        });
        break;
      }
      case 'floco': {
        const w = Math.max(3, r * 0.1);
        const bracos = () => {
          g.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const ca = Math.cos(a), sa = Math.sin(a);
            g.moveTo(0, 0);
            g.lineTo(ca * r, sa * r);
            [-1, 1].forEach((s) => {
              const b = a + s * 0.8;
              g.moveTo(ca * r * 0.6, sa * r * 0.6);
              g.lineTo(ca * r * 0.6 + Math.cos(b) * r * 0.32, sa * r * 0.6 + Math.sin(b) * r * 0.32);
            });
          }
          g.stroke();
        };
        g.strokeStyle = '#222'; g.lineWidth = w + 5; bracos();
        g.strokeStyle = c; g.lineWidth = w; bracos();
        break;
      }
      case 'sino': {
        g.beginPath();
        g.moveTo(-0.85 * r, 0.55 * r);
        g.bezierCurveTo(-0.6 * r, 0.35 * r, -0.55 * r, -0.1 * r, -0.5 * r, -0.4 * r);
        g.bezierCurveTo(-0.45 * r, -0.85 * r, 0.45 * r, -0.85 * r, 0.5 * r, -0.4 * r);
        g.bezierCurveTo(0.55 * r, -0.1 * r, 0.6 * r, 0.35 * r, 0.85 * r, 0.55 * r);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = '#ffd54f';
        g.beginPath(); g.arc(0, 0.72 * r, 0.17 * r, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.arc(0, -0.85 * r, 0.1 * r, 0, Math.PI * 2); g.fill(); g.stroke();
        break;
      }
      case 'coracao': {
        g.beginPath();
        g.moveTo(0, 0.9 * r);
        g.bezierCurveTo(-1.25 * r, 0.1 * r, -0.7 * r, -0.95 * r, 0, -0.35 * r);
        g.bezierCurveTo(0.7 * r, -0.95 * r, 1.25 * r, 0.1 * r, 0, 0.9 * r);
        g.closePath();
        g.fill(); g.stroke();
        break;
      }
    }
    g.restore();
  }

  // ---------- Interface: pincéis, carimbos, cores, tamanhos ----------
  const previas = [];

  function desenharPrevia(cv, id) {
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, cv.width, cv.height);
    const corPrevia = cor.toLowerCase() === '#ffffff' ? '#9e9e9e' : cor;
    if (id === 'borracha') {
      g.fillStyle = '#f8a5b8';
      g.strokeStyle = '#222';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(60, 16, 100, 38, 10);
      g.fill(); g.stroke();
      g.fillStyle = '#fff';
      g.fillRect(60, 16, 34, 38);
      g.strokeRect(60, 16, 34, 38);
      return;
    }
    const c = { g, cv, cor: corPrevia, tam: 14 };
    let a = { x: 18, y: 35 };
    const traco = FERR[id].iniciar(c, a);
    for (let x = 20; x <= 202; x += 3) {
      const b = { x, y: 35 + 14 * Math.sin(((x - 18) / 184) * Math.PI * 2) };
      traco.mover(a, b);
      a = b;
    }
    if (traco.fim) traco.fim();
  }

  function construirPinceis() {
    const box = $('pinceis');
    ORDEM_PINCEIS.forEach((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'botao pincel';
      b.dataset.ferr = id;
      b.title = FERR[id].nome;
      const cv = document.createElement('canvas');
      cv.width = 220; cv.height = 70;
      const t = document.createElement('span');
      t.textContent = FERR[id].nome;
      b.append(cv, t);
      b.addEventListener('click', () => escolherFerramenta(id));
      box.appendChild(b);
      previas.push({ cv, id });
    });
  }

  const previasCarimbo = [];
  function construirCarimbos() {
    const box = $('carimbos');
    CARIMBOS.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'botao carimbo';
      b.dataset.ferr = 'carimbo:' + s.id;
      b.title = 'Carimbo: ' + s.nome;
      const cv = document.createElement('canvas');
      cv.width = cv.height = 120;
      b.appendChild(cv);
      b.addEventListener('click', () => escolherFerramenta('carimbo:' + s.id));
      box.appendChild(b);
      previasCarimbo.push({ cv, id: s.id });
    });
  }

  function atualizarPrevias() {
    previas.forEach((p) => desenharPrevia(p.cv, p.id));
    const corPrevia = cor.toLowerCase() === '#ffffff' ? '#9e9e9e' : cor;
    previasCarimbo.forEach((p) => {
      const g = p.cv.getContext('2d');
      g.clearRect(0, 0, 120, 120);
      desenharCarimbo(g, p.id, 60, 60, 46, corPrevia, 0);
    });
    document.querySelector('#balde').style.color = cor.toLowerCase() === '#ffffff' ? '#9e9e9e' : cor;
  }

  function construirCores() {
    const box = $('cores');
    CORES.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cor';
      b.style.background = c;
      b.dataset.cor = c;
      b.title = 'Cor';
      b.setAttribute('aria-label', 'Escolher cor');
      b.addEventListener('click', () => escolherCor(c));
      box.appendChild(b);
    });
    const mais = document.createElement('label');
    mais.className = 'cor mais';
    mais.title = 'Mais cores';
    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = '#e53935';
    inp.addEventListener('input', () => escolherCor(inp.value));
    mais.appendChild(inp);
    box.appendChild(mais);
  }

  function construirTamanhos() {
    const box = $('tamanhos');
    TAMANHOS.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'botao tamanho';
      b.title = ['Fininho', 'Médio', 'Grosso', 'Bem grosso'][i];
      const bolinha = document.createElement('i');
      const d = [6, 12, 20, 32][i];
      bolinha.style.width = bolinha.style.height = d + 'px';
      b.appendChild(bolinha);
      b.addEventListener('click', () => escolherTamanho(i));
      box.appendChild(b);
    });
  }

  function escolherCor(c) {
    cor = c;
    if (ferramenta === 'borracha') ferramenta = 'pincel';
    document.querySelectorAll('.cor[data-cor]').forEach((el) => {
      el.classList.toggle('ativo', el.dataset.cor.toLowerCase() === c.toLowerCase());
    });
    atualizarPrevias();
    atualizarAtivos();
  }
  function escolherTamanho(i) {
    tamIdx = i;
    document.querySelectorAll('.tamanho').forEach((el, k) => el.classList.toggle('ativo', k === i));
    atualizarAnel();
  }
  function escolherFerramenta(f) {
    ferramenta = f;
    atualizarAtivos();
    atualizarAnel();
  }
  function atualizarAtivos() {
    document.querySelectorAll('[data-ferr]').forEach((el) => el.classList.toggle('ativo', el.dataset.ferr === ferramenta));
    $('balde').classList.toggle('ativo', ferramenta === 'balde');
    const semAnel = ferramenta === 'balde' || ferramenta.startsWith('carimbo:');
    tinta.classList.toggle('sem-anel', semAnel);
    if (semAnel) anel.style.display = 'none';
  }
  $('balde').addEventListener('click', () => escolherFerramenta('balde'));

  // ---------- Anel que mostra o tamanho do pincel ----------
  function atualizarAnel() {
    if (ferramenta === 'balde' || ferramenta.startsWith('carimbo:')) return;
    const f = FERR[ferramenta];
    const d = Math.max(10, TAMANHOS[tamIdx] * f.anel * escala);
    anel.style.width = anel.style.height = d + 'px';
    anel.style.margin = `${-d / 2}px 0 0 ${-d / 2}px`;
  }
  function moverAnel(e) {
    if (ferramenta === 'balde' || ferramenta.startsWith('carimbo:')) { anel.style.display = 'none'; return; }
    anel.style.display = 'block';
    anel.style.left = e.clientX + 'px';
    anel.style.top = e.clientY + 'px';
  }
  tinta.addEventListener('pointerenter', moverAnel);
  tinta.addEventListener('pointermove', moverAnel);
  tinta.addEventListener('pointerleave', () => { anel.style.display = 'none'; });

  // ---------- Tamanho da folha na tela ----------
  function ajustar() {
    const r = palco.getBoundingClientRect();
    const disponivelW = r.width - 12 - 8;
    const disponivelH = r.height - 12 - 8;
    escala = Math.max(0.2, Math.min(disponivelW / W, disponivelH / H));
    folha.style.width = Math.floor(W * escala) + 'px';
    folha.style.height = Math.floor(H * escala) + 'px';
    atualizarAnel();
  }
  window.addEventListener('resize', ajustar);

  // ---------- Desfazer / refazer ----------
  function salvarEstado() {
    historico.push(ctx.getImageData(0, 0, W, H));
    if (historico.length > LIMITE_DESFAZER) historico.shift();
    refazerPilha.length = 0;
    sujo = true;
    atualizarBotoes();
  }
  function descartarUltimoEstado() {
    historico.pop();
    atualizarBotoes();
  }
  function desfazer() {
    if (!historico.length) return;
    refazerPilha.push(ctx.getImageData(0, 0, W, H));
    ctx.putImageData(historico.pop(), 0, 0);
    atualizarBotoes();
  }
  function refazer() {
    if (!refazerPilha.length) return;
    historico.push(ctx.getImageData(0, 0, W, H));
    ctx.putImageData(refazerPilha.pop(), 0, 0);
    atualizarBotoes();
  }
  function atualizarBotoes() {
    $('desfazer').disabled = !historico.length;
    $('refazer').disabled = !refazerPilha.length;
  }
  $('desfazer').addEventListener('click', desfazer);
  $('refazer').addEventListener('click', refazer);
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); desfazer(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); refazer(); }
  });

  // ---------- Janela de confirmação ----------
  function confirmar(texto) {
    return new Promise((resolve) => {
      const m = $('modal');
      $('modal-texto').textContent = texto;
      m.hidden = false;
      const fechar = (v) => {
        m.hidden = true;
        $('modal-sim').onclick = $('modal-nao').onclick = null;
        resolve(v);
      };
      $('modal-sim').onclick = () => fechar(true);
      $('modal-nao').onclick = () => fechar(false);
      $('modal-nao').focus();
    });
  }

  function limparPintura() {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
  }

  $('limpar').addEventListener('click', async () => {
    if (!(await confirmar('Apagar tudo e começar de novo?'))) return;
    salvarEstado();
    limparPintura();
  });

  $('baixar').addEventListener('click', () => {
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const g = out.getContext('2d');
    g.drawImage(tinta, 0, 0);
    g.drawImage(linhas, 0, 0);
    out.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'meu-desenho-de-natal.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  });

  // ---------- Desenhos para colorir ----------
  function carregarImagem(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function desenharVetor(g, itens, s, ox, oy) {
    const lw = 7;
    g.save();
    g.translate(ox, oy);
    g.scale(s, s);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = '#000';
    g.fillStyle = '#000';
    for (const it of itens) {
      if (it.t === 'T') {
        const caminhos = it.ds.map((d) => new Path2D(d));
        g.lineWidth = it.w;
        caminhos.forEach((p) => g.stroke(p));
        g.globalCompositeOperation = 'destination-out';
        g.lineWidth = it.w - lw * 2;
        caminhos.forEach((p) => g.stroke(p));
        g.globalCompositeOperation = 'source-over';
        continue;
      }
      const p = new Path2D(it.d);
      if (it.t === 's') { g.lineWidth = lw; g.stroke(p); }
      else if (it.t === 'k') { g.fill(p); }
      else if (it.t === 'c') {
        g.globalCompositeOperation = 'destination-out';
        g.fill(p);
        g.globalCompositeOperation = 'source-over';
      }
    }
    g.restore();
  }

  function renderizarContorno(pag, g) {
    g.clearRect(0, 0, W, H);
    if (pag.tipo === 'img') {
      const img = imagens[pag.id];
      const s = Math.min((W - 60) / img.width, (H - 60) / img.height);
      const w = img.width * s, h = img.height * s;
      const x = (W - w) / 2, y = (H - h) / 2;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      // desenha 4 vezes com pequeno deslocamento para engrossar um pouco a linha
      for (const [dx, dy] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
        g.drawImage(img, x + dx, y + dy, w, h);
      }
    } else if (pag.tipo === 'vetor') {
      const s = Math.min((W - 60) / 800, (H - 60) / 800);
      desenharVetor(g, pag.itens, s, (W - 800 * s) / 2, (H - 800 * s) / 2);
    }
  }

  function construirDesenhos() {
    const nav = $('desenhos');
    const tmp = document.createElement('canvas');
    tmp.width = W; tmp.height = H;
    const tg = tmp.getContext('2d');
    PAGINAS.forEach((pag) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'botao miniatura';
      b.dataset.pagina = pag.id;
      b.title = pag.nome;
      const cv = document.createElement('canvas');
      cv.width = 184; cv.height = 138;
      const g = cv.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, cv.width, cv.height);
      renderizarContorno(pag, tg);
      g.imageSmoothingQuality = 'high';
      g.drawImage(tmp, 0, 0, cv.width, cv.height);
      const t = document.createElement('span');
      t.textContent = pag.nome;
      b.append(cv, t);
      b.addEventListener('click', () => trocarDesenho(pag));
      nav.appendChild(b);
    });
  }

  async function trocarDesenho(pag) {
    if (paginaAtual && paginaAtual.id === pag.id && !sujo) return;
    if (sujo && !(await confirmar('Trocar de desenho? O que você pintou vai ser apagado.'))) return;
    abrirDesenho(pag);
  }

  function abrirDesenho(pag) {
    paginaAtual = pag;
    temContorno = pag.tipo !== 'branco';
    renderizarContorno(pag, lctx);
    const dados = lctx.getImageData(0, 0, W, H).data;
    for (let i = 0, n = W * H; i < n; i++) alfaContorno[i] = dados[i * 4 + 3];
    limparPintura();
    historico.length = 0;
    refazerPilha.length = 0;
    sujo = false;
    atualizarBotoes();
    document.querySelectorAll('.miniatura').forEach((el) => el.classList.toggle('ativo', el.dataset.pagina === pag.id));
  }

  // ---------- Balde de tinta ----------
  function empacotar(hex) {
    const [r, g, b] = hexParaRgb(hex);
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }

  function balde(px, py) {
    let x0 = Math.floor(px), y0 = Math.floor(py);
    if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return false;

    // se clicou em cima da linha, procura um ponto livre bem perto
    if (temContorno && alfaContorno[y0 * W + x0] > BARREIRA) {
      let achou = false;
      for (let raio = 1; raio <= 8 && !achou; raio++) {
        for (let dy = -raio; dy <= raio && !achou; dy++) {
          for (let dx = -raio; dx <= raio && !achou; dx++) {
            const nx = x0 + dx, ny = y0 + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            if (alfaContorno[ny * W + nx] <= BARREIRA) { x0 = nx; y0 = ny; achou = true; }
          }
        }
      }
      if (!achou) return false;
    }

    const img = ctx.getImageData(0, 0, W, H);
    const d32 = new Uint32Array(img.data.buffer);
    const novo = empacotar(cor);
    const alvo = d32[y0 * W + x0];
    if (temContorno === false && alvo === novo) return false;

    const tr = alvo & 255, tg = (alvo >> 8) & 255, tb = (alvo >> 16) & 255;
    const visitado = new Uint8Array(W * H);

    const dentro = (i) => {
      if (visitado[i] || alfaContorno[i] > BARREIRA) return false;
      if (temContorno) return true;
      const v = d32[i];
      return Math.abs((v & 255) - tr) + Math.abs(((v >> 8) & 255) - tg) + Math.abs(((v >> 16) & 255) - tb) <= 90;
    };

    const pilha = [x0, y0];
    while (pilha.length) {
      const y = pilha.pop(), x = pilha.pop();
      let l = x;
      while (l >= 0 && dentro(y * W + l)) l--;
      l++;
      let r = x;
      while (r < W && dentro(y * W + r)) r++;
      r--;
      if (r < l) continue;
      for (let k = l; k <= r; k++) { visitado[y * W + k] = 1; d32[y * W + k] = novo; }
      for (const ny of [y - 1, y + 1]) {
        if (ny < 0 || ny >= H) continue;
        let dentroSpan = false;
        for (let k = l; k <= r; k++) {
          const ok = dentro(ny * W + k);
          if (ok && !dentroSpan) { pilha.push(k, ny); dentroSpan = true; }
          else if (!ok) dentroSpan = false;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return true;
  }

  // ---------- Pintar com o mouse ----------
  let traco = null;
  let ultimo = null;

  function posicao(e) {
    const r = tinta.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  }

  tinta.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const p = posicao(e);

    if (ferramenta === 'balde') {
      salvarEstado();
      if (!balde(p.x, p.y)) descartarUltimoEstado();
      return;
    }
    if (ferramenta.startsWith('carimbo:')) {
      salvarEstado();
      const raio = 20 + TAMANHOS[tamIdx] * 1.3;
      desenharCarimbo(ctx, ferramenta.slice(8), p.x, p.y, raio, cor, rnd(-0.2, 0.2));
      return;
    }

    salvarEstado();
    tinta.setPointerCapture(e.pointerId);
    ultimo = p;
    traco = FERR[ferramenta].iniciar({ g: ctx, cv: tinta, cor, tam: TAMANHOS[tamIdx] }, p);
  });

  tinta.addEventListener('pointermove', (e) => {
    if (!traco) return;
    const eventos = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (eventos.length ? eventos : [e])) {
      const p = posicao(ev);
      traco.mover(ultimo, p);
      ultimo = p;
    }
  });

  function terminar() {
    if (!traco) return;
    if (traco.fim) traco.fim();
    traco = null;
    ultimo = null;
  }
  tinta.addEventListener('pointerup', terminar);
  tinta.addEventListener('pointercancel', terminar);
  tinta.addEventListener('lostpointercapture', terminar);
  tinta.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- Início ----------
  async function iniciar() {
    construirPinceis();
    construirCarimbos();
    construirCores();
    construirTamanhos();

    await Promise.all(
      PAGINAS.filter((p) => p.tipo === 'img').map(async (p) => { imagens[p.id] = await carregarImagem(p.src); })
    );
    construirDesenhos();

    escolherCor(CORES[0]);
    escolherTamanho(1);
    escolherFerramenta('pincel');
    ajustar();
    abrirDesenho(PAGINAS[0]);
    // recalcula depois que o layout assentar
    requestAnimationFrame(ajustar);
    window.__pronto = true;
  }
  iniciar();
})();
