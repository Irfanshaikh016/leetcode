## 01. 75 DAYS GFG POTD ARTICLE CHALLENGE CHALLENGE(DAY 1/75)

The problem can be found at the following link: [Question Link](https://www.geeksforgeeks.org/problems/palindrome-string0817/1?utm_source=chatgpt.com)

### Problem Description

**Task:** Given a string s, find if it is a palindrome. A string is considered a palindrome if it reads the same forwards and backwards.Examples :Input: s = "abba"

#### Examples

##### Example 1

- **Output:**
```text
false
```
- **Explanation:** "abc" does not read the same forwards and backwards, so it is not a palindrome.

### Time and Auxiliary Space Complexity

- **Expected Time Complexity:** O(n)
- **Expected Auxiliary Space Complexity:** O(1)

### Accepted Solutions (1)

#### Solution 1 (Python)

- **Submitted:** 2026-12-27 12:15:23
- **Status:** Correct
- **Marks:** 1

```python
class Solution:
    def isPalindrome(self, s: str) -> bool:
        i=0
        j=len(s)-1
        while i<j:
            if s[i]!=s[j]:
                return False
            i+=1
            j-=1
        return True
```

*Generated on: 12/27/2026, 12:15:31 PM*