import { useParams } from 'react-router-dom'
import CollectionForm from './CollectionForm'

export default function CollectionsEditPage() {
  const { id } = useParams()
  return <CollectionForm mode="edit" collectionId={id} />
}
