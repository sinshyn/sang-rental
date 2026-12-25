import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { BrandMark } from "@/components/layout/brand-mark";
import { config } from "@fortawesome/fontawesome-svg-core";
config.autoAddCss = false;

export function SiteHeader({ logoUrl }: { logoUrl: string }) {
  return <header className="sticky top-0 z-50 bg-white/95 shadow-sm backdrop-blur-xl"><div className="hidden bg-[#063448] text-[#d1ecff] lg:block"><div className="mx-auto flex max-w-7xl justify-between px-12 py-1.5 text-xs"><span>Khám phá Đà Nẵng cùng SangRental</span><span>VI · VND</span></div></div><div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8 lg:h-20 lg:px-12"><Link href="/" className="flex shrink-0 items-center gap-2"><BrandMark logoUrl={logoUrl} fallback="water" /><span className="text-xl font-extrabold tracking-tight text-[#001e2c]">Sang<span className="text-[#087ea4]">Rental</span><span className="mt-1 block text-[9px] font-semibold tracking-[.15em] text-[#6f787e]">ĐÀ NẴNG · XE MÁY & Ô TÔ</span></span></Link><nav aria-label="Điều hướng chính" className="hidden items-center gap-1 rounded-xl bg-[#e9f5ff]/70 p-1 lg:flex"><Link href="/" className="rounded-lg px-4 py-2 text-sm font-semibold text-[#3f484e] hover:bg-white">Trang chủ</Link><Link href="/xe?family=Motorcycle" className="rounded-lg px-4 py-2 text-sm font-semibold text-[#3f484e] hover:bg-white">Thuê xe máy</Link><Link href="/xe?family=Car" className="rounded-lg px-4 py-2 text-sm font-semibold text-[#3f484e] hover:bg-white">Thuê ô tô</Link></nav><Link href="/xe" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#087ea4] px-3 py-2 text-sm font-semibold text-white sm:px-5">Xem xe <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" className="h-3 w-3" /></Link></div></header>;
}
