import { assetPath } from './assetPath'

type MoodCardProps = { icon: string; title: string; subtitle: string; selected: boolean; onClick: () => void }

export default function MoodCard({ icon, title, subtitle, selected, onClick }: MoodCardProps) {
  return <button onClick={onClick} className={`flex h-[113px] flex-col justify-center gap-3 rounded-2xl border px-[19px] py-4 text-left text-[#eee] transition-all ${selected ? 'border-[rgb(242_242_242_/_30%)] bg-[linear-gradient(105deg,#414143_0%,#555557_52%,#707072_100%)] shadow-[0_0_16px_rgba(225,225,225,0.34)]' : 'border-[#3b3b3e] bg-[linear-gradient(105deg,#2a2a2c_0%,#39393b_52%,#4b4b4d_100%)] hover:border-[#555558] hover:bg-none hover:bg-[#414144] hover:shadow-[0_0_13px_#8c8c8c80]'}`}>
    <span className="flex items-center gap-[10px] whitespace-nowrap text-[22px]">
      <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-[7px] bg-[#B4B4B4]">
        <span
          aria-hidden="true"
          className="absolute inset-[2px] rounded-[6px] bg-[#2D2D2D] [mask-composite:exclude] [-webkit-mask-composite:xor]"
          style={{
            maskImage: `linear-gradient(#000 0 0), url("${assetPath(icon)}")`,
            WebkitMaskImage: `linear-gradient(#000 0 0), url("${assetPath(icon)}")`,
            maskSize: '100% 100%, 100% 100%',
            WebkitMaskSize: '100% 100%, 100% 100%',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
          }}
        />
      </span>{title}
    </span>
    <span className="text-lg">{subtitle}</span>
  </button>
}
