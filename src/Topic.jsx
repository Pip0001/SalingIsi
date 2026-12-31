import React from 'react'
import { Tag } from 'lucide-react'
import { topics, techGroups, techTopics, parentTopic } from '../shared/topics'

export function Topic({ value }) {
  return (
    <span className="study-topic">
      <Tag size={14} aria-hidden="true" />
      {value.join(' · ')}
    </span>
  )
}

export function TopicSelect({ value, onChange, required = false }) {
  const technology = value.some(topic => parentTopic(topic) === 'Teknologi')
  const fields = value.filter(topic => techTopics.includes(topic))
  function toggle(topic) {
    if (topic === 'Teknologi' && technology)
      return onChange(value.filter(item => parentTopic(item) !== 'Teknologi'))
    const specific = techTopics.includes(topic)
    if (value.includes(topic)) {
      const remaining = value.filter(item => item !== topic)
      return onChange(specific && fields.length === 1 ? [...remaining, 'Teknologi'] : remaining)
    }
    onChange([...value.filter(item => !specific || item !== 'Teknologi'), topic])
  }
  function choice(topic) {
    return (
      <label key={topic}>
        <input type="checkbox" checked={topic === 'Teknologi' ? technology : value.includes(topic)}
          onChange={() => toggle(topic)} />
        {topic}
      </label>
    )
  }
  return (
    <fieldset className="audience-picker topic-picker">
      <legend>Kategori riset</legend>
      <p>{required ? 'Pilih minimal satu kategori. Kamu bisa memilih beberapa sekaligus.'
        : 'Tampilkan riset yang cocok dengan salah satu pilihan. Kosongkan untuk melihat semua kategori.'}</p>
      <div className="audience-list topic-options">{topics.map(choice)}</div>
      {technology && (
        <fieldset className="tech-fields">
          <legend>Bidang teknologi</legend>
          <p aria-live="polite">{fields.length ? fields.length + ' bidang dipilih'
            : required ? 'Teknologi umum' : 'Semua bidang teknologi'}</p>
          <div className="audience-list">
            {Object.entries(techGroups).map(([group, items]) => (
              <React.Fragment key={group}>
                <strong>{group}</strong>
                {items.map(choice)}
              </React.Fragment>
            ))}
          </div>
        </fieldset>
      )}
      {value.length > 0 && <div className="topic-summary">
        <Topic value={value} />
        <button type="button" className="link" onClick={() => onChange([])}>Kosongkan kategori</button>
      </div>}
    </fieldset>
  )
}
