import { useEffect } from "react"
import { useRouter } from "next/router"

// This used to be its own page; it now lives on the home page.
export default function Redirect() {
  const router = useRouter()
  useEffect(() => {
    router.replace("/#papers")
  }, [router])
  return null
}
