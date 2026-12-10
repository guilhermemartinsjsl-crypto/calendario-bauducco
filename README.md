# Calendário de idas à Bauducco

App estático responsivo para dezembro de 2026 e janeiro de 2027, com visualização pública e edição protegida.

## Comportamento

- Link público: mostra apenas dias previstos, confirmados e cancelados.
- Link administrativo: acrescente `?admin=1` ao final da URL.
- Somente o e-mail autorizado consegue salvar.
- Sábados aparecem no calendário, mas não podem ser editados.
- Todos os outros dias de dezembro/2026 e janeiro/2027 podem ser marcados.
- Um dia confirmado pode ter ida, volta ou ambos; cada trecho vale R$ 20.
- O Firestore envia mudanças em tempo real para quem estiver com a página aberta.

## 1. Criar o projeto no Firebase

1. Acesse https://console.firebase.google.com/ e clique em **Criar um projeto**.
2. Dê um nome, por exemplo `calendario-bauducco`.
3. Na tela inicial do projeto, clique no ícone **Web (`</>`)**.
4. Registre o app. Não é necessário ativar Firebase Hosting.
5. Copie o objeto `firebaseConfig` mostrado na tela.
6. Abra `firebase-config.js` e substitua os valores `COLE_AQUI`.
7. No mesmo arquivo, troque `SEU_EMAIL_GMAIL` pelo e-mail Google que somente você usará para editar.

## 2. Ativar login do administrador

1. No Firebase, abra **Authentication**.
2. Clique em **Get started / Primeiros passos**.
3. Em **Sign-in method / Método de login**, habilite **Google**.
4. Informe o e-mail de suporte solicitado e salve.

## 3. Criar o banco e aplicar as regras

1. Abra **Firestore Database** no Firebase.
2. Clique em **Create database / Criar banco de dados**.
3. Escolha a região mais próxima adequada ao projeto.
4. Pode iniciar em modo de produção.
5. Abra a aba **Rules / Regras**.
6. Copie todo o conteúdo do arquivo `firestore.rules` para o editor.
7. Dentro da regra, substitua `SEU_EMAIL_GMAIL` pelo mesmo e-mail usado em `firebase-config.js`.
8. Clique em **Publish / Publicar**.

Essas regras permitem leitura pública do calendário, mas gravação somente pela sua conta autenticada e verificada.

## 4. Criar o repositório no GitHub

1. Entre no GitHub e clique em **New repository**.
2. Nome sugerido: `calendario-bauducco`.
3. Escolha **Public** (GitHub Pages gratuito funciona diretamente em repositórios públicos; confira seu plano se quiser privado).
4. Crie o repositório.
5. Clique em **Add file > Upload files**.
6. Envie: `index.html`, `styles.css`, `app.js`, `firebase-config.js`, `firestore.rules`, `.nojekyll` e `README.md`.
7. Clique em **Commit changes**.

## 5. Ativar o GitHub Pages

1. No repositório, abra **Settings > Pages**.
2. Em **Build and deployment**, selecione **Deploy from a branch**.
3. Escolha a branch `main` e a pasta `/(root)`.
4. Clique em **Save**.
5. Aguarde alguns minutos. O GitHub mostrará uma URL parecida com:
   `https://SEU-USUARIO.github.io/calendario-bauducco/`

## 6. Autorizar o domínio no Firebase

1. Copie apenas o domínio do seu link: `SEU-USUARIO.github.io`.
2. No Firebase, abra **Authentication > Settings > Authorized domains**.
3. Adicione `SEU-USUARIO.github.io` caso ainda não apareça.

## 7. Inicializar e compartilhar

1. Abra primeiro seu link administrativo:
   `https://SEU-USUARIO.github.io/calendario-bauducco/?admin=1`
2. Clique em **Entrar para editar** e use o e-mail autorizado.
3. O app criará o calendário inicial com as datas já previstas.
4. Guarde o link com `?admin=1` somente para você.
5. Envie ao Rhuan apenas o link público, sem `?admin=1`:
   `https://SEU-USUARIO.github.io/calendario-bauducco/`

## Atualizações futuras

- Para mudar um status ou trecho, use o link administrativo. O Rhuan verá a atualização automaticamente pelo Firestore, sem novo envio.
- Para mudar cores, textos ou funcionamento, edite o arquivo correspondente no GitHub e confirme o commit. O GitHub Pages republicará a nova versão.

## Segurança importante

Esconder botões não protege o banco. A proteção real está em `firestore.rules`. Mantenha o e-mail idêntico nos dois arquivos e nunca publique uma regra com `allow write: if true`.
