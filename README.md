<div align="center">

<img src="docs/icon-512.png" width="120" alt="IPortal PS">

# IPortal PS

**Seu PS5 a um toque.**

Acesse os gerenciadores e payloads do seu PS5 direto do celular ou do PC,
na sua rede local — sem digitar IP e porta toda vez.

*By Gengis Khan (Pérola Negra)* · **V0.1.0 beta**

[![Download](https://img.shields.io/badge/Download-Release%20V0.1.0%20beta-0070d1?style=for-the-badge)](https://github.com/gengiskhan101/IPortal-PS/releases)

</div>

<p align="center">
  <img src="docs/screenshots/01-tela-inicial.png" width="220" alt="Tela inicial">
  <img src="docs/screenshots/02-busca-ps5-na-rede.png" width="220" alt="Buscar PS5 na rede">
  <img src="docs/screenshots/03-adicionar-payload.png" width="220" alt="Adicionar payload">
  <img src="docs/screenshots/04-idiomas.png" width="220" alt="Idiomas">
</p>

<p align="center"><b>No PC (Windows)</b></p>

<p align="center">
  <img src="docs/screenshots/07-pc-tela-inicial.png" width="460" alt="Tela inicial no PC">
  <img src="docs/screenshots/08-pc-busca-ps5-na-rede.png" width="460" alt="Buscar PS5 na rede no PC">
</p>

## O que é

O IPortal PS é um painel de atalhos para os serviços web que rodam no PS5
desbloqueado (Payload Manager, Prospero Manager, ShadowMountPlus etc.).
Em vez de abrir o navegador e digitar `http://192.168.1.100:8084` toda vez,
você cadastra o console uma vez e abre cada gerenciador com um toque, em
janela própria dentro do app.

Disponível para **Android (APK)** e **Windows 64-bit (portátil, sem instalar)**.

## Recursos

- 🎮 **Abas por console** — cadastre mais de um PS5, cada um com nome, IP e portais próprios
- 🔎 **Buscar PS5 na rede** — encontra o console na rede local — só lista o IP que responder nas duas portas juntas, 9021 (elfldr) e 8084 (Payload Manager); com mais de um PS5, cada um vira um resultado e preenche nome e IP; ideal para quem não usa IP fixo. Ao trocar o IP de um console, os endereços dos portais são atualizados sozinhos
- 🧩 **Lista pré-cadastrada** — os gerenciadores mais usados já vêm prontos, só adicionar; dá para excluir itens da lista e restaurar o padrão
- ➕ **Cadastro manual de qualquer payload** — nome, endereço (só a porta, IP:porta ou endereço completo), ícone, cor, nota e favorito. Novos apps aparecem toda hora: nada de lista fechada
- 🪟 **Janelas e barra de recentes opcional** — um gerenciador em tela cheia; a partir do segundo, abas com nome. Barra de recentes reposicionável (lateral, superior ou inferior) e desligável
- 🎨 **4 temas** — Diurno, Noturno, Pérola Negra e PlayStation Clássico 30 anos
- 🌍 **12 idiomas** — Português (Brasil), English, 简体中文, Français, Deutsch, Italiano, 日本語, Magyar, Polski, Русский, Español, Українська
- 💾 **Backup** — exportar/importar consoles, portais e ajustes por arquivo ou texto
- 📷 **QR code** de cada endereço, arrastar para reordenar, puxar para atualizar e zoom por pinça no Android

## Gerenciadores pré-cadastrados

| Gerenciador | Porta |
|---|---|
| Payload Manager | 8084 |
| Prospero Manager | 7070 |
| ShadowMountPlus | 10101 |
| PS5 Download Manager | 8130 |
| CheatRunner | 9999 |
| PKG Manager | 8844 |
| PS5 Cleanup | 9100 |

## Download

Baixe na página de **[Releases](https://github.com/gengiskhan101/IPortal-PS/releases)**:

- `IPortal-PS-0.1.0-beta.apk` — Android
- `IPortal-PS-0.1.0-beta-win64.zip` — Windows 64-bit portátil (extraia e abra o `IPortal PS.exe`)

## Como usar

1. O celular/PC e o PS5 precisam estar **na mesma rede local** (mesmo Wi-Fi/roteador), com o desbloqueio e os gerenciadores rodando no console.
2. Abra o IPortal PS e cadastre o console: nome + IP do PS5 — ou toque em **Buscar PS5 na rede** e escolha o console encontrado.
3. Adicione os portais pela **Lista pré-cadastrada** ou em **Adicionar payload** (o IP do console já vem preenchido; basta a porta).
4. Toque em **Abrir** e use o gerenciador dentro do app.

> 💡 Fixar o IP do PS5 no roteador (reserva de DHCP) evita recadastro. Sem IP fixo, a busca na rede resolve: edite o console, busque de novo e salve — os portais acompanham o IP novo.

## Privacidade

Tudo fica **no seu aparelho**: consoles, portais e ajustes são salvos localmente, sem conta, sem nuvem e sem telemetria. O app só conversa com os endereços que você cadastra, na sua rede local. A busca de PS5 varre apenas a sua sub-rede local procurando as portas 9021 (elfldr) e 8084 (Payload Manager) juntas no mesmo IP — nenhum dado sai da rede.

## Avisos honestos

- É uma **versão beta (V0.1.0)**: pode ter falhas. Relatos e sugestões são bem-vindos nas Issues.
- **Android:** fora da Play Store, o sistema pede para permitir "instalar apps de fonte desconhecida" na primeira instalação. Isso é normal para APKs baixados direto.
- **Windows:** o SmartScreen pode avisar na primeira abertura porque o executável não tem assinatura comercial. Clique em **Mais informações → Executar assim mesmo**.
- O app **não desbloqueia o console** nem distribui payloads: ele só abre, num painel organizado, os serviços web que já rodam no seu PS5. Use apenas na sua rede e nos seus aparelhos.

## Compilar a partir do código-fonte

Estrutura: `www/` é a interface (HTML/CSS/JS puro, fonte única);
`android/` é a casca Android (Java, sem bibliotecas externas);
`electron/` é a casca Windows (Electron); `tests/` roda com o Node.

**Testes**

```bash
node --test tests/logic.test.js tests/search.test.js
```

**Android (APK)** — precisa de JDK 17 e Android SDK (build-tools 34.0.0, platform android-34):

```bash
export ANDROID_SDK_ROOT="$HOME/Android/Sdk"   # ajuste para o seu SDK
export KEYSTORE_PASS="uma-senha-sua"
./build-apk.sh
# gera dist/IPortal-PS-0.1.0-beta.apk
```

A chave de assinatura oficial **não** está neste repositório. Na primeira
compilação o script gera a sua própria chave (`iportal.keystore`, fora do
Git) — guarde-a: um APK assinado com outra chave não instala por cima do
oficial, e vice-versa.

**Windows (EXE)** — precisa de Node.js:

```bash
./scripts/sync-www.sh        # copia www/ para electron/www/
cd electron
npm install
npx electron-packager . "IPortal PS" --platform=win32 --arch=x64 --icon=icon.ico --out=../dist --overwrite
```

> Por que `electron/www/` existe? O Electron carrega a interface de dentro
> da própria pasta e o packager empacota só `electron/`. A fonte única é
> `www/`; `scripts/sync-www.sh` mantém a cópia em dia.

## Licença

Copyright © 2026 Gengis Khan (Pérola Negra). O IPortal PS é software livre,
licenciado sob a [GNU General Public License v3.0](LICENSE) (GPL-3.0): você
pode usar, copiar, modificar e distribuir, desde que versões modificadas
distribuídas também tenham o código-fonte aberto sob a mesma licença.

## English

**IPortal PS — "Your PS5 at a touch."** A shortcut panel for the web
managers/payloads running on your jailbroken PS5 (Payload Manager, Prospero
Manager, ShadowMountPlus, PS5 Download Manager, CheatRunner, PKG Manager,
PS5 Cleanup and anything
else you add manually). Register each console once — or let **Find PS5 on
network** locate it on your LAN — and open every manager in its own in-app
window, on **Android (APK)** or **Windows 64-bit (portable)**.

Highlights: per-console tabs, LAN discovery with automatic portal address
updates when the console IP changes, preset list you can trim/restore,
manual registration of any payload (icon, color, note, favorite), optional
recents rail, 4 themes, 12 languages, backup export/import and QR codes.
Everything is stored locally on your device — no account, no cloud, no
telemetry. The app only talks to the addresses you register, on your local
network.

Download from **[Releases](https://github.com/gengiskhan101/IPortal-PS/releases)**.
This is a **beta**: Android will ask to allow installs from unknown sources,
and Windows SmartScreen may warn on first run (More info → Run anyway) since
the executable has no commercial code signature. IPortal PS does not jailbreak
your console or distribute payloads — it just opens the web services already
running on your PS5. Build instructions are in the Portuguese section above
("Compilar a partir do código-fonte"); the official signing key is not in
this repository, so building from source signs with your own key.

License: Copyright © 2026 Gengis Khan (Pérola Negra), free software under
the [GNU General Public License v3.0](LICENSE) (GPL-3.0) — modified versions
you distribute must also ship their source under the same license.

---

<div align="center">

**IPortal PS** · Seu PS5 a um toque. · *By Gengis Khan (Pérola Negra)*

</div>
