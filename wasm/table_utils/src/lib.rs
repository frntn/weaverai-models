use core::{ptr, slice, str};
use std::string::String;
use std::vec::Vec;

#[no_mangle]
pub extern "C" fn alloc(size: usize) -> *mut u8 {
    if size == 0 {
        return ptr::null_mut();
    }
    let mut buffer = Vec::with_capacity(size);
    let ptr = buffer.as_mut_ptr();
    core::mem::forget(buffer);
    ptr
}

#[no_mangle]
pub extern "C" fn dealloc(ptr: *mut u8, capacity: usize) {
    if capacity == 0 || ptr.is_null() {
        return;
    }
    unsafe {
        Vec::from_raw_parts(ptr, 0, capacity);
    }
}

#[no_mangle]
pub extern "C" fn prefix_match_case_insensitive(
    data_ptr: *const u8,
    data_len: usize,
    prefix_ptr: *const u8,
    prefix_len: usize,
) -> u32 {
    if prefix_len == 0 {
        return 1;
    }
    if prefix_len > data_len {
        return 0;
    }
    let data = unsafe { slice::from_raw_parts(data_ptr, data_len) };
    let prefix = unsafe { slice::from_raw_parts(prefix_ptr, prefix_len) };
    for idx in 0..prefix_len {
        let a = data[idx].to_ascii_lowercase();
        let b = prefix[idx].to_ascii_lowercase();
        if a != b {
            return 0;
        }
    }
    1
}

#[no_mangle]
pub extern "C" fn parse_decimal(ptr: *const u8, len: usize) -> f64 {
    if len == 0 {
        return f64::NAN;
    }
    let raw = unsafe { slice::from_raw_parts(ptr, len) };
    let as_str = match str::from_utf8(raw) {
        Ok(v) => v.trim(),
        Err(_) => return f64::NAN,
    };
    if as_str.is_empty() {
        return f64::NAN;
    }
    let mut normalized = String::with_capacity(as_str.len());
    for ch in as_str.chars() {
        match ch {
            '0'..='9' | '.' | '-' => normalized.push(ch),
            ',' => normalized.push('.'),
            _ => {}
        }
    }
    if normalized.is_empty() {
        return f64::NAN;
    }
    normalized.parse::<f64>().unwrap_or(f64::NAN)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_prefix_case_insensitive() {
        let data = b"Flux Pro";
        let prefix = b"flux";
        assert_eq!(prefix_match_case_insensitive(data.as_ptr(), data.len(), prefix.as_ptr(), prefix.len()), 1);
    }

    #[test]
    fn parse_decimal_handles_commas() {
        let text = b"37,5";
        let value = parse_decimal(text.as_ptr(), text.len());
        assert!((value - 37.5).abs() < f64::EPSILON);
    }
}
