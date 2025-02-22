import Image from "next/image";
import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>Selamat Datang di AZ-GPT</h1>
          <p className={styles.description}>
            AI Chatbot yang siap membantu Anda!
          </p>
        </header>

        <div className={styles.chatPrompt}>
          <p className={styles.chatText}>
            Ingin berbicara dengan AZ-GPT? Klik tombol di bawah untuk memulai percakapan!
          </p>

          <div className={styles.ctas}>
            <a
              className={styles.primary}
              href="/chat"
              target="_blank"
              rel="noopener noreferrer"
            >
              Mulai Percakapan
            </a>
          </div>
        </div>
      </main>

      <footer className={styles.footer}>
        <p>&copy; 2025 AZ-GPT. All Rights Reserved.</p>
      </footer>
    </div>
  );
}
