import { Brain, BookOpen, HeartPulse, Leaf, Sparkles, Dumbbell } from 'lucide-react'

export const categories = [
  { name: 'Physical health', icon: HeartPulse, color: '#f08a70', tint: '#fff0eb' },
  { name: 'Mental wellness', icon: Brain, color: '#9273d8', tint: '#f1edfc' },
  { name: 'Memory improvement', icon: Sparkles, color: '#d38b3e', tint: '#fff5e6' },
  { name: 'Learning and education', icon: BookOpen, color: '#5487c7', tint: '#ecf3fc' },
  { name: 'Fitness', icon: Dumbbell, color: '#49a88f', tint: '#eaf6f1' },
  { name: 'Personal development', icon: Leaf, color: '#78a365', tint: '#edf5ea' },
]

export function categoryFor(name) {
  return categories.find((category) => category.name === name) || categories[0]
}
