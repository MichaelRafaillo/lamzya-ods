import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { ROUTES } from '../../constants/routes'

export default function Breadcrumb({ items = [], className = 'mb-5' }) {
  return (
    <div className={className}>
      <ul className="m-0 p-0 list-none">
        <li className="inline-block relative top-[3px] text-base text-primary-500 font-Inter">
          <Link to={ROUTES.DASHBOARD} className="inline-flex items-center">
            <Icon icon="heroicons-outline:home" className="inline-block align-middle" />
            <Icon
              icon="heroicons-outline:chevron-right"
              className="relative text-slate-500 text-sm rtl:rotate-180 inline-block align-middle mx-1"
            />
          </Link>
        </li>

        {items.map((item, index) => {
          const isLast = index === items.length - 1

          return (
            <li
              key={`${item.label}-${index}`}
              className={`inline-block relative text-sm font-Inter align-middle ${
                isLast ? 'text-slate-500 dark:text-white' : 'text-primary-500'
              }`}
            >
              {item.to && !isLast ? (
                <Link to={item.to} className="inline-flex items-center">
                  {item.label}
                </Link>
              ) : (
                <span className="inline-flex items-center breadcrumb-current">{item.label}</span>
              )}

              {!isLast && (
                <Icon
                  icon="heroicons-outline:chevron-right"
                  className="relative top-[3px] text-slate-500 rtl:rotate-180 inline-block align-middle mx-1"
                />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
