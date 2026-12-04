#!/bin/bash
# fetch.sh: og images + 1440x900 above-the-fold screenshots from official pages
cd "$(dirname "$0")/img"
og() { curl -sL -A "Mozilla/5.0" -m 20 -o "$1" "$2" -w "og $1 %{http_code} %{size_download}\n"; }
og apple-pay-og.png "https://www.apple.com/v/apple-pay/w/images/meta/applepay__y5k3pljb97mq_og.png"
og apple-wallet-og.png "https://www.apple.com/v/wallet/j/images/meta/apple_wallet__0zf6h6pg0pum_og.png"
og stripe-identity-og.jpg "https://images.stripeassets.com/fzn2n1nzq965/3dvSQS0sA7dGdBJSIk6UnR/eac65a5e0f8a791c5880c391561d7537/Identity_social_card_-_visual.jpg?q=80"
og clear-og.png "https://cdn.prod.website-files.com/646a6ec3f634076bc7bf77f2/6b11aae1030212c150add6d5_CLEAR_graphimage.png"
og world-id-og.png "https://world-cdn.worldcoin.org/worldcoin-company-website/ad5eBp1ZCF7ETL3S_WorldID.png?auto=format%2Ccompress&w=2400&h=1260"
og things-og.jpg "https://culturedcode.com/things/2024-01-20/images/meettheallnewthings2-io75.jpg"
og arc-farewell-og.png "https://arc.net/farewell/og.png"
og rabbit-os3-og.jpg "https://www.rabbit.tech/og/os3-launch.jpg"
og passkeys-dev-og.png "https://passkeys.dev/img/logo1280x640.png"
shot() { google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --window-size=1440,900 --virtual-time-budget=8000 --screenshot="$1" "$2" 2>/dev/null; echo "shot $1 $(stat -c%s "$1" 2>/dev/null)"; }
shot s-apple-wallet.png https://www.apple.com/wallet/
shot s-apple-pay.png https://www.apple.com/apple-pay/
shot s-stripe-identity.png https://stripe.com/identity
shot s-clear.png https://www.clearme.com/
shot s-world-id.png https://world.org/world-id
shot s-things.png https://culturedcode.com/things/
shot s-linear.png https://linear.app/
shot s-arc.png https://arc.net/
shot s-rabbit.png https://www.rabbit.tech/
shot s-passkeys.png https://passkeys.dev/
shot s-cashapp.png https://cash.app/
shot s-robinhood.png https://robinhood.com/us/en/
shot s-concordium-brandkit.png https://www.concordium.com/brand-kit
shot s-concordium-agents.png https://www.concordium.com/
shot s-producthunt.png https://www.producthunt.com/
shot s-idme.png https://www.id.me/
shot s-apple-id-in-wallet.png https://www.apple.com/wallet/id/
shot s-apple-passkeys.png https://support.apple.com/guide/iphone/use-passkeys-to-sign-in-to-apps-and-websites-iphf538ea8d0/ios
