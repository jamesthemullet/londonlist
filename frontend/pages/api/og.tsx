import type { NextApiRequest, NextApiResponse } from "next";
import {
	buildOgMeta,
	ogTitleFontSize,
	truncateOgTitle,
} from "../../lib/og-image";

// Node runtime, not Edge: OpenNext (Cloudflare Workers) doesn't support Edge API routes.
export default async function handler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	const { searchParams } = new URL(req.url ?? "/", "http://localhost");
	const title = truncateOgTitle(searchParams.get("title") ?? "My London List");
	const username = searchParams.get("u") ?? "";
	const itemCount = Number(searchParams.get("n") ?? "0");
	const doneCount = Number(searchParams.get("d") ?? "0");

	const meta = buildOgMeta(itemCount, doneCount);

	const fontSize = ogTitleFontSize(title);

	// Imported here, not from "next/og": OpenNext only swaps @vercel/og for its Workers
	// (edge) build when the route itself imports it. next/og's own import is never patched,
	// so on Cloudflare it loads the Node build, which reads files and compiles Wasm at runtime.
	// webpackIgnore keeps it a native import() for that patch to find (webpack would
	// otherwise turn it into a require()).
	const { ImageResponse } = await import(
		/* webpackIgnore: true */ "next/dist/compiled/@vercel/og/index.node.js"
	);
	const image = new ImageResponse(
		<div
			style={{
				display: "flex",
				flexDirection: "column",
				width: "1200px",
				height: "630px",
				background:
					"linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%)",
				padding: "60px 70px",
				fontFamily: "Georgia, serif",
				color: "#ffffff",
			}}
		>
			<div
				style={{
					display: "flex",
					fontSize: 26,
					opacity: 0.55,
					marginBottom: "auto",
					letterSpacing: "0.04em",
				}}
			>
				London List
			</div>
			<div
				style={{
					fontSize,
					fontWeight: 700,
					lineHeight: 1.1,
					marginBottom: 20,
					maxWidth: 960,
				}}
			>
				{title}
			</div>
			{username && (
				<div style={{ fontSize: 26, opacity: 0.65, marginBottom: 16 }}>
					by {username}
				</div>
			)}
			{meta && (
				<div
					style={{
						display: "flex",
						fontSize: 22,
						opacity: 0.6,
						background: "rgba(255,255,255,0.08)",
						padding: "10px 18px",
						borderRadius: 8,
					}}
				>
					{meta}
				</div>
			)}
		</div>,
		{
			width: 1200,
			height: 630,
		},
	);

	// next/og's default has no s-maxage, so the CDN wouldn't cache it and every fetch
	// would re-run this function. The URL encodes all inputs, so caching is safe.
	res.setHeader("Content-Type", "image/png");
	res.setHeader(
		"Cache-Control",
		"public, immutable, no-transform, max-age=31536000, s-maxage=31536000",
	);
	res.status(200).send(Buffer.from(await image.arrayBuffer()));
}
