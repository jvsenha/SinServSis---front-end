import { useState } from 'react'
import { Navbar } from "./components/Navbar"

function App() {
  const navItems = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Contact", href: "/contact" }
  ]

  return (
    <>
      <Navbar className="" title="SindServSis" items={navItems} />
    </>
  )
}

export default App
