import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/not-found.json";
import "./not-found.css";

export default function NotFound() {
  const t = messages.vi;
  return <main id="main-content" className="not-found-page">
    <div className="not-found-scene">
      <h1 className="not-found-heading">404<span className="sr-only"> — {t.title}</span></h1>
      <div className="not-found-art" aria-hidden="true" />
      <p className="sr-only">{t.description}</p>
      <Link href="/" className="not-found-home"><FontAwesomeIcon icon={faHouse} aria-hidden="true" />{t.home}</Link>
    </div>
  </main>;
}
