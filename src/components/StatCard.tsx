import { assetPath } from './assetPath'

type StatCardProps = { icon: string; title: string; value: string; note: string; noteType: string }
const noteColors: Record<string, string> = { orange: 'text-[#ff642f]', green: 'text-[#17c64c]', red: 'text-[#ff353b]' }

export default function StatCard({ icon, title, value, note, noteType }: StatCardProps) {
  return <article className="relative h-[154px] overflow-hidden rounded-[20px] border border-[#39393c] bg-[#252527] px-[15px] py-[13px]">
    <div className="flex items-center gap-[10px]"><img className="h-6 w-6 rounded-[7px] border border-[#414144] object-contain p-1" src={assetPath(icon)} alt="" /><h3 className="m-0 text-xl font-normal">{title}</h3></div>
    <div className="absolute bottom-[46px] left-[15px] flex items-baseline gap-3 whitespace-nowrap text-4xl">{value}<span className={`text-sm ${noteColors[noteType] ?? ''}`}>{note}</span></div>
    <button className="absolute bottom-0 left-0 right-0 flex h-[42px] items-center justify-between border-0 bg-[linear-gradient(100deg,#242426,#69696d)] px-[15px] text-sm text-[#f4f4f4]">see details <span className="text-xl">→</span></button>
  </article>
}
