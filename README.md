# Pintura de Natal

Site estático (HTML, CSS e JS puro) para crianças pintarem desenhos de Natal no computador.
Não precisa de instalação, build nem configuração.

## Como publicar no Vercel

**Opção 1: arrastando a pasta**
1. Acesse vercel.com e entre na sua conta.
2. Clique em "Add New... > Project" e depois em "Import" ou use `vercel` pelo terminal dentro desta pasta.
3. Em "Framework Preset" deixe **Other** e não preencha comando de build nem pasta de saída.

**Opção 2: pelo Git**
1. Suba o conteúdo desta pasta para um repositório no GitHub.
2. No Vercel, importe o repositório, framework **Other**, sem comando de build.

**Testar no computador:** é só abrir o `index.html` no navegador (funciona sem internet).

## Arquivos

- `index.html`, `style.css`, `app.js`: o site.
- `originais.js`: desenhos originais (árvore, boneco de neve, presente, meia, rena), feitos em código.
- `imagens.js`: contornos das duas imagens de colorir, embutidos no arquivo.

## Mudar alguma coisa

- Cores: lista `CORES` no começo do `app.js`.
- Tamanhos do pincel: `TAMANHOS` no `app.js`.
- Tirar o botão "Baixar imagem": apague a linha do `id="baixar"` no `index.html`.
