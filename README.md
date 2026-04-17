# xmemo

[日本語](#日本語) | [English](#english)

---

## English

A Chrome extension that lets you save personal memos about X (formerly Twitter) users and display them on the timeline.

When you follow many people, it's easy to forget: "Who is this person?" or "What did we talk about?" With xmemo, you can jot down quick notes about anyone and see them right on the timeline.

### Features

- **Memo icons on the timeline** - A memo icon automatically appears next to tweets from users you've saved a memo for. Click to view.
- **Add memos directly from the timeline** - Click the "+" button next to any username to add, edit, or delete a memo on the spot.
- **Manage from the popup** - Use the toolbar icon to view, search, add, edit, or delete all your memos.
- **Dark / Light mode** - Automatically matches your X theme setting.
- **Profile page integration** - Open the popup on a profile page and the handle is auto-filled.

### Install

#### Chrome Web Store

(Coming soon)

#### Manual Install

1. Clone this repository

```bash
git clone https://github.com/daiaoki/xmemo.git
```

2. Open `chrome://extensions` in Chrome
3. Enable "Developer mode" (top right)
4. Click "Load unpacked" and select the `xmemo/` directory

### Privacy

- All data is stored locally in your browser (`chrome.storage.local`)
- No data is sent to any external server
- No analytics or tracking

See [Privacy Policy](https://daiaoki.github.io/xmemo/privacy-policy) for details.

### Development

See [docs/setup.md](docs/setup.md) for local development instructions.

### Contributing

Issues and pull requests are welcome on [GitHub](https://github.com/daiaoki/xmemo).

### License

MIT

---

## 日本語

X (旧Twitter) のユーザーについてメモを記録し、タイムラインで表示する Chrome 拡張機能。

フォローしている人が多いと「この人誰だっけ？」「いつどんな話をしたっけ？」となりがちです。xmemo を使えば、ユーザーごとにメモを残しておくことで、タイムラインを眺めながらすぐに思い出せます。

### 機能

- **タイムライン上でメモを表示** - メモがあるユーザーのツイートに自動でアイコンを表示。クリックするとメモの内容を確認できる
- **タイムラインから直接メモを追加** - ユーザー名の横に表示される「+」ボタンからその場でメモを追加・編集・削除
- **ポップアップからも管理** - ツールバーのアイコンからメモの一覧表示・検索・追加・編集・削除
- **ダーク/ライトモード対応** - X のテーマ設定に自動追従
- **プロフィールページ連携** - プロフィールページでポップアップを開くと、ハンドルが自動入力される

### インストール

#### Chrome Web Store

(準備中)

#### 手動インストール

1. このリポジトリをクローン

```bash
git clone https://github.com/daiaoki/xmemo.git
```

2. Chrome で `chrome://extensions` を開く
3. 右上の「デベロッパーモード」をオンにする
4. 「パッケージ化されていない拡張機能を読み込む」をクリックし、`xmemo/` ディレクトリを選択

### プライバシー

- すべてのデータはブラウザ内にローカル保存されます（`chrome.storage.local`）
- 外部サーバーへのデータ送信は一切ありません
- アナリティクスやトラッキングもありません

詳細は [プライバシーポリシー](https://daiaoki.github.io/xmemo/privacy-policy) をご覧ください。

### 開発

ローカル開発手順は [docs/setup.md](docs/setup.md) を参照してください。

### コントリビュート

Issue や Pull Request は [GitHub](https://github.com/daiaoki/xmemo) で受け付けています。

### ライセンス

MIT
