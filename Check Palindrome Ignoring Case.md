## 01. Check Palindrome Ignoring Case

The problem can be found at the following link: [Question Link](https://www.geeksforgeeks.org/problems/check-palindrome--141628/1?utm_source=chatgpt.com)

### Problem Description

**Task:** Given a string s consisting only of English alphabets, check whether it is a palindrome or not, ignoring the case of the letters. A string is a palindrome if it reads the same forward and backward when case differences are ignored. Return true if s is a palindrome, otherwise return false.Examples:Input: s = "Hello"

#### Examples

##### Example 1

- **Output:**
```text
true
```
- **Explanation:** TenEt = = tEneT as we are ignoring the case.

### Time and Auxiliary Space Complexity

- **Expected Time Complexity:** O(n)
- **Expected Auxiliary Space Complexity:** O(1)

### Accepted Solutions (3)

#### Solution 1 (Python)

- **Submitted:** 2026-12-05 12:08:25
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def isPalindrome(self, s: str) -> bool:
        i=0
        j=len(s)-1
        while i<j:
            if not s[i].isalnum():
                i+=1
            elif not s[j].isalnum():
                j-=1
            elif s[i].lower() != s[j].lower():
                return False
            else:
                i+=1
                j-=1
        return True
```

#### Solution 2 (Python)

- **Submitted:** 2026-12-05 12:07:15
- **Status:** Correct
- **Marks:** 0

```python
class Solution:
    def isPalindrome(self, s: str) -> bool:
        i=0
        j=len(s)-1
        while i<j:
            if not s[i].isalnum():
                i+=1
            elif not s[j].isalnum():
                j-=1
            elif s[i].lower() != s[j].lower():
                return False
            else:
                i+=1
                j-=1
        return True
```

#### Solution 3 (Python)

- **Submitted:** 2026-12-05 12:07:04
- **Status:** Correct
- **Marks:** 1

```python
class Solution:
    def isPalindrome(self, s: str) -> bool:
        i=0
        j=len(s)-1
        while i<j:
            if not s[i].isalnum():
                i+=1
            elif not s[j].isalnum():
                j-=1
            elif s[i].lower() != s[j].lower():
                return False
            else:
                i+=1
                j-=1
        return True
```

*Generated on: 12/5/2026, 12:08:37 PM*