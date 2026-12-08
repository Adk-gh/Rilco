import { Icon } from "../../../components/common/ui";
export default function DriverHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/60 bg-zinc-50/90 px-5 pb-3 pt-4 backdrop-blur-md">
      <div className="mx-auto flex max-w-md items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">{title}</h1>
          <p className="text-xs text-zinc-400">{subtitle}</p>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-full bg-zinc-900 text-xs font-bold text-white">
          MR
        </div>
      </div>
    </header>
  );
}
