# Ametrino — espelho estático (ametrinort.com.br)

Cópia fiel do site original (WordPress, tema próprio "Ametrino" + Click to Chat) como **site estático**, pronta para a Vercel. Não precisa de build, banco nem PHP.

## Como subir na Vercel
1. Crie uma conta na Vercel e um repositório (GitHub/GitLab) com o conteúdo desta pasta, **ou** use a CLI: `npx vercel` dentro da pasta.
2. Em *Add New → Project*, importe o repositório/pasta.
3. Configure: **Framework Preset: Other**, **Build Command: vazio**, **Output Directory: vazio** (raiz `.`), Install Command vazio. O `vercel.json` já define URLs com barra final (`/contato/`), redirects antigos (`/?p=123` → `/contato/`, `/feed`) e cache dos arquivos.
4. Deploy. A página 404 é a `404.html`.

## Domínio (quando recuperar o DNS)
- Na Vercel: *Project → Settings → Domains* → adicione `ametrinort.com.br` e `www.ametrinort.com.br` (deixe um redirecionando para o outro).
- No DNS do domínio: registro `A` do domínio raiz para `76.76.21.21` e `CNAME` de `www` para `cname.vercel-dns.com` (confira os valores que a Vercel mostrar na tela, eles têm prioridade).
- O e-mail `contato@ametrinort.com.br` depende dos registros MX do domínio, não da hospedagem: preserve-os.
- As tags `canonical`, o `sitemap.xml` e o `robots.txt` já apontam para `https://ametrinort.com.br`.

## Formulário de contato
- Aparência idêntica à original. A original enviava por PHP (WordPress) — isso não existe mais.
- Hoje (sem configurar nada): ao enviar, abre o aplicativo de e-mail do visitante com a mensagem preenchida para `contato@ametrinort.com.br` (`mailto:`).
- Para enviar sem abrir o e-mail do visitante, use um serviço de formulários sem servidor (ex.: Formspree, Basin, Getform; muitos têm plano gratuito). Crie o formulário no serviço e coloque a URL em `contato/index.html`: `<form class="ametrino-contact-form" data-endpoint="https://formspree.io/f/SEU_ID">`. O `assets-site/contato.js` envia por `fetch` e mostra sucesso/erro. Nada foi ativado, nenhuma conta foi criada, nenhum segredo está no código. O campo oculto `website` é o anti-spam (honeypot).

## O que não foi copiado
- Painel WordPress, banco de dados, plugins e código PHP do tema (`/wp-admin`, `/wp-json`, `xmlrpc.php`, W3 Total Cache). Posts/blog: a página `/blog/` existe e foi copiada, mas o site não tinha posts publicados.
- O processamento do formulário (ver acima) e o feed RSS `/feed/` (redireciona para a home).
- Mapas, WhatsApp, Instagram e Facebook continuam externos (iframe do Google Maps e links `wa.me`).
- Se existiam outras mídias não usadas em nenhuma página, não foram baixadas.

## Conferência
- `node scripts/checar-links.mjs` verifica se todos os links/recursos internos existem.
- Para ver local: `npx serve .` (atenção: o `serve` sem configuração remove a barra final; a Vercel segue o `vercel.json`).
