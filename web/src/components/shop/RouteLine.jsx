import { CubeIcon, HomeIcon, MapPinIcon } from "@heroicons/react/24/outline";

/** From us to the customer, with the box where the order is now. The app has the same in mobile/src/components/shop/RouteLine.jsx. */
export default function RouteLine({ route }) {
  if (!route) return null;
  const at = `${Math.round(route.progress * 100)}%`;
  return (
    <div className="route-line" role="img" aria-label={`From ${route.from} to ${route.to}. Now: ${route.now}.`}>
      <div className="flex justify-between gap-6 text-sm">
        {[["From", route.from], ["To", route.to]].map(([label, place], i) => (
          <p key={label} className={`min-w-0 ${i ? "text-right" : ""}`}>
            <span style={{ color: "var(--text-secondary)" }}>{label}</span>
            <span className="block break-words text-base font-semibold">{place}</span>
          </p>
        ))}
      </div>
      <div className="route-line__track">
        <span className="route-line__done" style={{ width: at }} />
        <span className="route-line__end left-0"><MapPinIcon className="h-4 w-4" /></span>
        <span className="route-line__end right-0" data-reached={route.progress >= 1 || undefined}><HomeIcon className="h-4 w-4" /></span>
        <span className="route-line__box" style={{ left: `clamp(1.125rem, ${at}, 100% - 1.125rem)` }}><CubeIcon className="h-5 w-5" /></span>
      </div>
      <p className="text-center"><span style={{ color: "var(--text-secondary)" }}>Now:</span> <span className="font-semibold">{route.now}</span></p>
    </div>
  );
}
