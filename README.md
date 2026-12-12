# 副反応ダッシュボード

厚生労働省のサイトにてPDF形式で掲載されている「新型コロナワクチン副反応疑い報告」のデータを見やすく整理し、 多くの人にとって見やすく、データから知見を得やすくするためのサイトです。以下のリンクからご覧いただけます。

> [副反応ダッシュボード](https://vaccinesosjapan.github.io/dashboard/#/)

スマートフォンやタブレットなどからご覧いただく際には、以下のQRコードを読み取っていただければ上記リンクを開けます。

![サイトのQRコード](./media/dashboard-qr.png)

## ブラウザーコンソールの確認

全ページをChromiumで巡回し、コンソールの警告・エラーと実行時エラーをデスクトップ幅（1280px）・モバイル幅（800px）で確認できます。

```sh
npm i
npx playwright install chromium --only-shell
npm run test:browser-console
```

Node.js 20以上が必要です。初回のみChromiumヘッドレスシェルのインストールが必要です。確認スクリプトが開発サーバーを起動・終了します。
