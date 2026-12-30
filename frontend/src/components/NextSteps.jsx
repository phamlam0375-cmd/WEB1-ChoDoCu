// Khung hướng dẫn bên cạnh biểu mẫu: cho người dùng biết điều gì diễn ra sau khi gửi.
export default function NextSteps({ title, steps }) {
  return (
    <aside className="rounded-2xl bg-emerald-950 p-6 text-white lg:sticky lg:top-24">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <ol className="mt-5 space-y-5">
        {steps.map(([name, text], index) => (
          <li key={name} className="relative flex gap-3">
            {index < steps.length - 1 && <span className="absolute bottom-[-1.1rem] left-[0.8rem] top-7 w-px bg-white/20" aria-hidden="true" />}
            <span className="grid size-6.5 shrink-0 place-items-center rounded-full bg-emerald-500 text-xs font-bold text-emerald-950">{index + 1}</span>
            <div>
              <p className="text-sm font-semibold">{name}</p>
              <p className="mt-0.5 text-sm leading-6 text-white/75">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  )
}
