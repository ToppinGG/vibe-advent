import { SANTA_LETTER as L } from '../../data/content.ts'

export default function Letter() {
  return (
    <div className="act letter">
      <p className="letter-to">{L.to}</p>
      {L.body.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p className="letter-sign">{L.sign}</p>
    </div>
  )
}
