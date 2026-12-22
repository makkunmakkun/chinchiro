# みんなでチンチロ

リンクを送るだけで友達と遊べる、2〜6人用のチンチロです。登録はいりません。

- `index.html` ゲーム本体
- `net.js` 卓の通信。公開MQTT中継(EMQX / HiveMQ)を経由し、内容はURLの `#` 以降の合言葉から作った鍵で暗号化します
- `mqtt.min.js` [MQTT.js](https://github.com/mqttjs/MQTT.js) 5.10.1(MIT)

ビルド不要の静的サイトです。GitHub Pagesでそのまま公開できます。
