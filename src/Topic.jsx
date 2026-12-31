import React from 'react'
import { Tag } from 'lucide-react'
import { topics, techGroups, parentTopic } from '../shared/topics'
import { Select } from './ui'

export function Topic({ value }) {
  return (
    <span className="study-topic">
      <Tag size={14} aria-hidden="true" />
      {value}
    </span>
  )
}

export function TopicSelect({ value, onChange, required = false }) {
  const category = parentTopic(value)
  return (
    <>
      <label>
        Kategori riset
        <Select required={required} value={category} onChange={e => onChange(e.target.value)}>
          <option value="" disabled={required}>{required ? 'Pilih kategori' : 'Semua kategori'}</option>
          {topics.map(topic => <option key={topic}>{topic}</option>)}
        </Select>
      </label>
      {category === 'Teknologi' && (
        <label>
          Bidang teknologi
          <Select value={value} onChange={e => onChange(e.target.value)}>
            <option value="Teknologi">{required ? 'Teknologi umum' : 'Semua bidang teknologi'}</option>
            {Object.entries(techGroups).map(([group, fields]) => (
              <optgroup key={group} label={group}>
                {fields.map(field => <option key={field}>{field}</option>)}
              </optgroup>
            ))}
          </Select>
        </label>
      )}
    </>
  )
}
