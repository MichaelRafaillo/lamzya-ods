import { useParams } from 'react-router-dom'
import InventoryTransferForm from './InventoryTransferForm'

export default function InventoryTransfersEditPage() {
  const { id } = useParams()
  return <InventoryTransferForm mode="edit" transferId={id} />
}
