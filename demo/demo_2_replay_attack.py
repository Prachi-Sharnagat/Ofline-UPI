import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from demo.run_all_demos import run_demo_2, clean_workspace

if __name__ == "__main__":
    clean_workspace()
    run_demo_2()
