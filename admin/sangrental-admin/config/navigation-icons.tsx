import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faIdCardClip, faImages, faNewspaper, faPhotoFilm, faStar, faUser, faUsersGear } from "@fortawesome/free-solid-svg-icons";

type IconProps = { className?: string };

export function OfferImageIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faPhotoFilm} className={className} aria-hidden="true" />; }
export function ArticleIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faNewspaper} className={className} aria-hidden="true" />; }
export function CustomerAlbumIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faImages} className={className} aria-hidden="true" />; }
export function CustomerReviewIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faStar} className={className} aria-hidden="true" />; }
export function AccountIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faUsersGear} className={className} aria-hidden="true" />; }
export function CustomerIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faUser} className={className} aria-hidden="true" />; }
export function EmployeeIcon({ className }: IconProps) { return <FontAwesomeIcon icon={faIdCardClip} className={className} aria-hidden="true" />; }
