import * as React from 'react'
import Svg, { Rect, Path } from 'react-native-svg'

function EyeIcon(props) {
  return (
    <Svg width={120} height={120} viewBox='0 0 120 120' {...props}>
      <Rect width={120} height={120} fill='white' rx={24} />
      <Path
        d='M60 40C40 40 24 60 24 60C24 60 40 80 60 80C80 80 96 60 96 60C96 60 80 40 60 40ZM60 70C54.5 70 50 65.5 50 60C50 54.5 54.5 50 60 50C65.5 50 70 54.5 70 60C70 65.5 65.5 70 60 70ZM60 54C56.7 54 54 56.7 54 60C54 63.3 56.7 66 60 66C63.3 66 66 63.3 66 60C66 56.7 63.3 54 60 54Z'
        fill='#4b6cb7'
      />
    </Svg>
  )
}

export default EyeIcon
