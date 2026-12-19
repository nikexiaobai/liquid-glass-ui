import React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { Fixture } from './app'
import 'liquid-glass-ui/style.css'
hydrateRoot(document.getElementById('root'), <Fixture />, {
  onRecoverableError(error) {
    window.hydrationError = error.message
  },
})
