import type { Metadata } from "next";
import { chatGPTSignInPath, chatGPTSignOutPath, getChatGPTUser } from "./chatgpt-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "LINE Community Hub", description: "LINE公式アカウント連携コミュニティシステムの確認版" };

export default async function Home() {
  const user = await getChatGPTUser();
  if (!user) return <main className="auth-shell"><section className="auth-card"><p className="auth-kicker">LINE COMMUNITY HUB</p><h1>コミュニティ確認版</h1><p>このサイトは認証された利用者だけが確認できます。ChatGPTでサインインして続けてください。</p><a className="auth-button" href={chatGPTSignInPath("/")}>ChatGPTでサインイン</a><p className="auth-note">本番版では、この認証に加えてLIFFによるLINEユーザー識別を接続します。</p></section></main>;
  return <main className="site-frame"><header className="site-header"><div><span>LINE COMMUNITY HUB</span><h1>コミュニティ確認版</h1></div><div className="site-user">{user.displayName}<a href={chatGPTSignOutPath("/")}>サインアウト</a></div></header><iframe className="demo-frame" src="/demo/index.html" title="LINE Community Hub" /></main>;
}
