export default function AppLogo({ appName = 'EventSphere', size = 'md' }) {
  const imgSize = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo.jpg"
        alt={appName}
        className={`${imgSize} rounded-xl object-cover shadow-sm ring-1 ring-black/5 dark:ring-white/10`}
      />
      <div className="flex flex-col leading-none">
        <span className="font-bold text-base tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {appName}
        </span>
        <span className="text-[10px] font-medium text-[#4F46E5] dark:text-indigo-400 tracking-wide uppercase">
          Campus Events
        </span>
      </div>
    </div>
  );
}
