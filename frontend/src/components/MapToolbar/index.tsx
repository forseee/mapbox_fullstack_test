import Button from "../Button"
import styles from "./style.module.css"

export type ToolbarAction = {
  label: string
  onClick: () => void
}

type MapToolbarProps = {
  actions: ToolbarAction[]
}

const MapToolbar = ({ actions }: MapToolbarProps) => {
  return (
    <div className={styles.toolbar}>
      {actions.map(({ label, onClick }) => (
        <Button key={label} label={label} onClick={onClick} />
      ))}
    </div>
  )
}

export default MapToolbar
