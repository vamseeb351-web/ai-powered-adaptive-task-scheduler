import { assetPath } from './assetPath'

type AnalyticsStatCardProps = { icon: string; title: string; value: string; note?: string; noteType?: 'orange' | 'green'; footer: string }

export default function AnalyticsStatCard({ icon, title, value, note, noteType, footer }: AnalyticsStatCardProps) {
  return <article className="relative h-[154px] overflow-hidden rounded-[20px] border border-[#39393c] bg-[linear-gradient(110deg,#222224_0%,#29292b_100%)] px-[15px] py-[13px]">
    <div className="flex items-center gap-[10px]"><img className="h-6 w-6 rounded-[7px] border border-[#414144] object-contain p-1" src={assetPath(icon)} alt="" /><h2 className="m-0 whitespace-nowrap text-xl font-normal">{title}</h2></div>
    <div className="absolute bottom-[46px] left-[15px] flex items-baseline gap-3 whitespace-nowrap text-4xl">{value}{note && <span className={`text-sm ${noteType === 'green' ? 'text-[#17c64c]' : 'text-[#ff642f]'}`}>{note}</span>}</div>
    <div className="absolute bottom-0 left-0 right-0 flex h-[42px] items-center bg-[linear-gradient(100deg,#242426,#69696d)] px-[15px] text-sm">{footer}</div>
  </article>
}
