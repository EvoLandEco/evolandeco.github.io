import styles from "./not-found.module.css";
export const metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <section className={styles.page}>
      <svg className={styles.net} viewBox="0 0 560 420" aria-hidden="true">
        <path className={styles.links} d="M56 208 188 92M56 208 176 322M188 92 330 60M188 92 176 322M176 322 308 358M330 60 486 118M486 118 508 268M308 358 508 268M330 60 508 268" />
        <path className={styles.lost} d="M188 92 344 206M176 322 344 206M344 206 486 118M308 358 344 206M344 206 508 268" />
        {[[56, 208, 15], [188, 92, 11], [330, 60, 17], [486, 118, 11], [508, 268, 15], [308, 358, 11], [176, 322, 17]].map(([x, y, r]) => <circle key={x} className={styles.node} cx={x} cy={y} r={r} />)}
        <circle className={styles.gap} cx="344" cy="206" r="38" />
      </svg>
      <div className={styles.words}>
        <h1>Page not found</h1>
        <p>This address is not part of the website.</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Home is a static document in public/ */}
        <a className={styles.home} href="/">Go to the homepage</a>
      </div>
    </section>
  );
}
