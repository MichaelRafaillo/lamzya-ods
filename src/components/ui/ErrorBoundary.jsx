import { Component } from 'react'

/**
 * Catches render errors so one failing widget (e.g. charts) does not blank the page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong.',
    }
  }

  componentDidCatch(error, info) {
    console.error(this.props.name || 'ErrorBoundary', error, info)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback
      return (
        <div className="card">
          <div className="card-body p-6 text-sm text-rose-600 dark:text-rose-400">
            {this.state.message}
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
