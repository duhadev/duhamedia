/** Load-in regiment slots (Hero Load-in.dc.html: badge/body/CTA/steps at 480/550/620/700ms); extra items continue every 70ms. */
export function regimentDelay(index: number): number {
  const slots = [480, 550, 620, 700]
  return index < slots.length ? slots[index] : 700 + (index - 3) * 70
}
