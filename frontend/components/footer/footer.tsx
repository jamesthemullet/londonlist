import Link from 'next/link';
import styles from './footer.module.css';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.tagline}>Your London bucket list, beautifully organised.</p>
        <nav aria-label="Footer navigation" className={styles.nav}>
          <Link href="/" className={styles.link}>Home</Link>
          <Link href="/explore" className={styles.link}>Explore</Link>
          <Link href="/templates" className={styles.link}>Starter Lists</Link>
          <Link href="/pricing" className={styles.link}>Pricing</Link>
          <Link href="/faq" className={styles.link}>FAQ</Link>
          <Link href="/register" className={styles.link}>Sign up free</Link>
          <Link href="/login" className={styles.link}>Log in</Link>
        </nav>
      </div>
      <Link href="/" className={styles.wordmark}>London List</Link>
      <nav aria-label="Legal" className={styles.legalNav}>
        <Link href="/privacy-policy" className={styles.legalLink}>Privacy Policy</Link>
        <Link href="/terms-of-service" className={styles.legalLink}>Terms of Service</Link>
      </nav>
      <p className={styles.copy}>&copy; {year} London List. All rights reserved.</p>
    </footer>
  );
}
