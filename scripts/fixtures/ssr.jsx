import React from 'react'
import { renderToString } from 'react-dom/server'
import { Fixture } from './app'
export const html = renderToString(<Fixture />)
