import Image from 'next/image';

export default function ClosedLink({ title, text }: { title: string; text: string }) {
  return (
    <main className="min-h-dvh px-6 py-7 flex flex-col items-center">
      <Image src="/logo.png" alt="Velaro" width={125} height={26} className="self-start" />
      <div className="flex-1 w-full max-w-[440px] flex flex-col justify-center gap-2.5">
        <h1 className="font-serif text-[44px] leading-[1.05]">{title}</h1>
        <p className="text-soft">{text}</p>
      </div>
    </main>
  );
}
