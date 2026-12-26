import * as React from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import CloseIcon from '@mui/icons-material/Close'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import { VirtualWindow } from 'virtual-window'
import type { VirtualWindowConfigure } from 'virtual-window'
import styles from './AutoComplete.module.css'

export interface AutoCompleteItem {
  label: string
  value: string | number
  disabled?: boolean
}

export interface AutoCompleteProps {
  items: AutoCompleteItem[]
  value?: AutoCompleteItem['value'] | null
  defaultValue?: AutoCompleteItem['value'] | null
  onChange?: (value: AutoCompleteItem['value'] | null, item: AutoCompleteItem | null) => void
  onInputChange?: (value: string) => void
  label?: React.ReactNode
  placeholder?: string
  disabled?: boolean
  required?: boolean
  error?: boolean
  helperText?: React.ReactNode
  fullWidth?: boolean
  size?: 'small' | 'medium'
  id?: string
  name?: string
  className?: string
  style?: React.CSSProperties
  noOptionsText?: React.ReactNode
  maxVisibleItems?: number
}

interface AutoCompleteOptionProps {
  item?: AutoCompleteItem
  index?: number
  highlightedIndex: number
  selectedValue: AutoCompleteItem['value'] | null
  getOptionId: (index: number) => string
  onHighlight: (index: number) => void
  onSelect: (item: AutoCompleteItem) => void
}

const OPTION_HEIGHT = 36

function AutoCompleteOption({
  item,
  index = 0,
  highlightedIndex,
  selectedValue,
  getOptionId,
  onHighlight,
  onSelect,
}: AutoCompleteOptionProps) {
  if (!item) {
    return null
  }

  const classNames = [styles.option]

  if (index === highlightedIndex) {
    classNames.push(styles.optionHighlighted)
  }

  if (item.value === selectedValue) {
    classNames.push(styles.optionSelected)
  }

  if (item.disabled) {
    classNames.push(styles.optionDisabled)
  }

  return (
    <div
      id={getOptionId(index)}
      role="option"
      aria-selected={item.value === selectedValue}
      aria-disabled={item.disabled || undefined}
      className={classNames.join(' ')}
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={() => {
        if (!item.disabled) {
          onHighlight(index)
        }
      }}
      onClick={() => {
        if (!item.disabled) {
          onSelect(item)
        }
      }}
    >
      {item.label}
    </div>
  )
}

export function AutoComplete({
  items,
  value,
  defaultValue = null,
  onChange,
  onInputChange,
  label,
  placeholder,
  disabled = false,
  required,
  error,
  helperText,
  fullWidth,
  size,
  id,
  name,
  className,
  style,
  noOptionsText = 'Sin opciones',
  maxVisibleItems = 8,
}: AutoCompleteProps) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId
  const listboxId = `${inputId}-listbox`
  const inputRef = React.useRef<HTMLInputElement>(null)
  const scrollElementRef = React.useRef<HTMLDivElement | null>(null)
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = React.useState(defaultValue)
  const selectedValue = (isControlled ? value : internalValue) ?? null
  const selectedItem = React.useMemo(
    () => items.find((item) => item.value === selectedValue) ?? null,
    [items, selectedValue],
  )
  const [inputValue, setInputValue] = React.useState(selectedItem?.label ?? '')
  const [isTyping, setIsTyping] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1)

  const getFilteredItems = React.useCallback(
    (nextInputValue: string, typing: boolean) => {
      const query = nextInputValue.trim().toLocaleLowerCase()

      if (!typing || query.length === 0) {
        return items
      }

      return items.filter((item) => item.label.toLocaleLowerCase().includes(query))
    },
    [items],
  )

  const filteredItems = React.useMemo(
    () => getFilteredItems(inputValue, isTyping),
    [getFilteredItems, inputValue, isTyping],
  )

  const getOptionId = React.useCallback(
    (index: number) => `${inputId}-option-${index}`,
    [inputId],
  )

  const findFirstEnabledIndex = React.useCallback(
    (list: AutoCompleteItem[], startIndex = 0, direction: 1 | -1 = 1) => {
      if (list.length === 0) {
        return -1
      }

      for (let offset = 0; offset < list.length; offset += 1) {
        const index = (startIndex + offset * direction + list.length * 2) % list.length

        if (!list[index].disabled) {
          return index
        }
      }

      return -1
    },
    [],
  )

  React.useEffect(() => {
    if (!isTyping) {
      setInputValue(selectedItem?.label ?? '')
    }
  }, [isTyping, selectedItem])

  React.useEffect(() => {
    if (!open) {
      return
    }

    setHighlightedIndex((currentIndex) => {
      if (
        currentIndex >= 0 &&
        currentIndex < filteredItems.length &&
        !filteredItems[currentIndex].disabled
      ) {
        return currentIndex
      }

      const selectedIndex = filteredItems.findIndex((item) => item.value === selectedValue)

      if (selectedIndex >= 0 && !filteredItems[selectedIndex].disabled) {
        return selectedIndex
      }

      return findFirstEnabledIndex(filteredItems)
    })
  }, [filteredItems, findFirstEnabledIndex, open, selectedValue])

  const scrollHighlightedOptionIntoView = React.useCallback(
    (index: number) => {
      const scrollElement = scrollElementRef.current

      if (!scrollElement || index < 0) {
        return
      }

      const optionTop = index * OPTION_HEIGHT
      const optionBottom = optionTop + OPTION_HEIGHT
      const visibleTop = scrollElement.scrollTop
      const visibleBottom = visibleTop + scrollElement.clientHeight

      if (optionTop < visibleTop) {
        scrollElement.scrollTop = optionTop
      } else if (optionBottom > visibleBottom) {
        scrollElement.scrollTop = optionBottom - scrollElement.clientHeight
      }
    },
    [],
  )

  React.useEffect(() => {
    if (open) {
      scrollHighlightedOptionIntoView(highlightedIndex)
    }
  }, [highlightedIndex, open, scrollHighlightedOptionIntoView])

  const openDropdown = () => {
    if (disabled) {
      return
    }

    setOpen(true)
  }

  const closeDropdown = React.useCallback(() => {
    setOpen(false)
    setHighlightedIndex(-1)
    setIsTyping(false)
    setInputValue(selectedItem?.label ?? '')
  }, [selectedItem])

  const selectItem = (item: AutoCompleteItem) => {
    if (!isControlled) {
      setInternalValue(item.value)
    }

    setInputValue(item.label)
    setIsTyping(false)
    setOpen(false)
    setHighlightedIndex(-1)
    onChange?.(item.value, item)
  }

  const moveHighlight = (direction: 1 | -1) => {
    if (filteredItems.length === 0) {
      return
    }

    const startIndex = highlightedIndex >= 0 ? highlightedIndex + direction : direction === 1 ? 0 : -1
    const nextIndex = findFirstEnabledIndex(filteredItems, startIndex, direction)

    if (nextIndex >= 0) {
      setHighlightedIndex(nextIndex)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || event.nativeEvent.isComposing || event.keyCode === 229) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()

      if (!open) {
        setOpen(true)
      } else {
        moveHighlight(1)
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()

      if (!open) {
        setOpen(true)
      } else {
        moveHighlight(-1)
      }
    } else if (event.key === 'Home' && open) {
      event.preventDefault()
      setHighlightedIndex(findFirstEnabledIndex(filteredItems))
    } else if (event.key === 'End' && open) {
      event.preventDefault()
      setHighlightedIndex(findFirstEnabledIndex(filteredItems, filteredItems.length - 1, -1))
    } else if (event.key === 'Enter' && open && highlightedIndex >= 0) {
      event.preventDefault()
      const item = filteredItems[highlightedIndex]

      if (item && !item.disabled) {
        selectItem(item)
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      closeDropdown()
    }
  }

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value
    const nextFilteredItems = getFilteredItems(nextValue, true)

    setInputValue(nextValue)
    setIsTyping(true)
    setOpen(true)
    setHighlightedIndex(findFirstEnabledIndex(nextFilteredItems))
    onInputChange?.(nextValue)
  }

  const clearSelection = () => {
    if (!isControlled) {
      setInternalValue(null)
    }

    setInputValue('')
    setIsTyping(true)
    setOpen(true)
    setHighlightedIndex(findFirstEnabledIndex(items))
    onChange?.(null, null)
    onInputChange?.('')
    inputRef.current?.focus()
  }

  const handleConfigure = ({ scrollingElement }: VirtualWindowConfigure) => {
    scrollElementRef.current = scrollingElement ?? null
    scrollHighlightedOptionIntoView(highlightedIndex)
  }

  const rootClassName = [styles.root, fullWidth ? styles.fullWidth : '', className]
    .filter(Boolean)
    .join(' ')
  const visibleItems = Math.min(filteredItems.length, maxVisibleItems)
  const showClearButton = !disabled && inputValue.length > 0

  return (
    <ClickAwayListener onClickAway={closeDropdown}>
      <div
        className={rootClassName}
        style={style}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            closeDropdown()
          }
        }}
      >
        <TextField
          id={inputId}
          name={name}
          inputRef={inputRef}
          label={label}
          placeholder={placeholder}
          value={inputValue}
          disabled={disabled}
          required={required}
          error={error}
          helperText={helperText}
          fullWidth={fullWidth}
          size={size}
          autoComplete="off"
          onFocus={openDropdown}
          onChange={handleInputChange}
          inputProps={{
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-expanded': open,
            'aria-controls': open ? listboxId : undefined,
            'aria-activedescendant':
              open && highlightedIndex >= 0 ? getOptionId(highlightedIndex) : undefined,
            onClick: openDropdown,
            onKeyDown: handleKeyDown,
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                {showClearButton ? (
                  <IconButton
                    aria-label="Limpiar"
                    size="small"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={clearSelection}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                ) : null}
                <IconButton
                  aria-label={open ? 'Cerrar opciones' : 'Abrir opciones'}
                  size="small"
                  disabled={disabled}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (open) {
                      closeDropdown()
                    } else {
                      openDropdown()
                    }
                    inputRef.current?.focus()
                  }}
                >
                  <KeyboardArrowDownIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
        {open && !disabled ? (
          <Paper className={styles.dropdown} elevation={4}>
            {filteredItems.length > 0 ? (
              <div
                id={listboxId}
                role="listbox"
                style={{ height: visibleItems * OPTION_HEIGHT }}
              >
                <VirtualWindow
                  className={styles.virtualWindow}
                  list={filteredItems}
                  itemSize={OPTION_HEIGHT}
                  overscan={1}
                  onConfigure={handleConfigure}
                  item={
                    <AutoCompleteOption
                      highlightedIndex={highlightedIndex}
                      selectedValue={selectedValue}
                      getOptionId={getOptionId}
                      onHighlight={setHighlightedIndex}
                      onSelect={selectItem}
                    />
                  }
                />
              </div>
            ) : (
              <div className={styles.noOptions} role="presentation">
                {noOptionsText}
              </div>
            )}
          </Paper>
        ) : null}
      </div>
    </ClickAwayListener>
  )
}

export default AutoComplete
