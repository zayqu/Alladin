/** How the banner looks on the home page: words on a solid area, the photo beside them. */
export default function BannerPreview({ title, subtitle, buttonLabel, imageUrl }) {
  return (
    <div className="grid min-h-52 grid-cols-2 overflow-hidden rounded-xl" style={{ background: "#1a1712", color: "#fff" }}>
      <div className="flex flex-col items-start justify-center p-5">
        <p className="text-xl font-bold leading-tight">{title.trim() || "Banner title"}</p>
        {subtitle.trim() ? <p className="mt-2 text-sm" style={{ color: "rgb(255 255 255 / 0.85)" }}>{subtitle.trim()}</p> : null}
        {buttonLabel.trim() ? <span className="admin-btn-primary mt-4">{buttonLabel.trim()}</span> : null}
      </div>
      <div className="relative bg-white">
        {imageUrl.trim() ? <img key={imageUrl} src={imageUrl.trim()} alt="" className="absolute inset-0 h-full w-full object-contain p-2" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null}
      </div>
    </div>
  );
}
