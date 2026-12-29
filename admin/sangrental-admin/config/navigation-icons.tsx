import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faImages, faNewspaper, faPhotoFilm, faStar } from "@fortawesome/free-solid-svg-icons";

type IconProps = { className?: string };

export function OfferImageIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faPhotoFilm} className={className} aria-hidden="true" />; }
export function ArticleIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faNewspaper} className={className} aria-hidden="true" />; }
export function CustomerAlbumIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faImages} className={className} aria-hidden="true" />; }
export function CustomerReviewIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faStar} className={className} aria-hidden="true" />; }
