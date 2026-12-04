import { useParams } from 'react-router-dom'
import InventoryPurchaseForm from './InventoryPurchaseForm'

export default function InventoryPurchasesEditPage() {
  const { id } = useParams()
  return <InventoryPurchaseForm mode="edit" purchaseId={id} />
}
